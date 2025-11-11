const express = require('express');
const router = express.Router();
const jwt = require('jsonwebtoken');
const db = require('./../../db');
const { use } = require('react');
const decrypt = require('./veryfy-token').decrypt;
const encrypt = require('./veryfy-token').encrypt;
const { exec } = require("child_process");
const { get } = require('http');

const checkAvailability = (extension, callback) => {
    const sqlCheckExtension = 'SELECT * FROM asterisk_cdr_rports.admin_Application_Access WHERE extension = ?;';
    db.query(sqlCheckExtension, [extension], (err, results) => {
        if (err) {
            console.error('Error checking extension availability:', err);
            callback(err, null);
            return;
        }

        if (results.length > 0) {
            callback(null, results[0]);  // return the record (Core, Record, Report)
        } else {
            callback(null, null);  // no record found
        }
    });
};

function getMotherboardId(callback) {
    // Try Linux command first
    exec('cat /sys/class/dmi/id/board_serial', (err, stdout) => {
        if (!err && stdout.trim()) {
            return callback(null, stdout.trim());
        }

        // If Linux command fails, try Windows command
        exec('wmic baseboard get serialnumber', (winErr, winStdout) => {
            if (!winErr && winStdout.trim()) {
                const lines = winStdout.trim().split('\n');
                const id = lines[1]?.trim();
                if (id) {
                    return callback(null, id);
                }
            }

            // If both fail, return error
            return callback(new Error('Unable to retrieve motherboard ID'));
        });
    });
}

const getLicenseData = (callback) => {
    let originalMotherboardId = '';

    // ✅ Get motherboard ID first
    getMotherboardId((err, id) => {
        if (err) {
            console.error('Error getting motherboard ID:', err);
            return callback(new Error('Internal Server Error - Error Code : 0X0001'));
        } else {
            originalMotherboardId = id;
            console.log('Original Motherboard ID:', originalMotherboardId);
        }

        const sql = `SELECT * FROM asterisk_cdr_rports.licence_data;`;

        db.query(sql, (err, result) => {
            if (err) {
                return callback(new Error('Internal Server Error - Error Code : 0X0003'));
            }

            const stopText = 'ZA6y2nw4h9#uiwp';
            let totalSupervisorCount = 0;

            result.forEach(row => {
                try {
                    const decryptedKey = decrypt(row.licence_key);
                    const stopIndex = decryptedKey.indexOf(stopText);

                    if (stopIndex !== -1) {
                        const motherboardId = decryptedKey.substring(0, stopIndex);
                        const startPos = stopIndex + stopText.length;

                        const startDate = decryptedKey.substring(startPos, startPos + 8);
                        const endDate = decryptedKey.substring(startPos + 8, startPos + 16);
                        const supervisorCount = Number(decryptedKey.substring(startPos + 16, startPos + 20));
                        const agentCount = Number(decryptedKey.substring(startPos + 20, startPos + 24));

                        // ✅ Check expiry
                        const endDateObj = new Date(
                            endDate.substring(0, 4),
                            Number(endDate.substring(4, 6)) - 1,
                            endDate.substring(6, 8)
                        );
                        const currentDate = new Date();
                        const timeDiff = endDateObj - currentDate;
                        const remainingDays = Math.ceil(timeDiff / (1000 * 60 * 60 * 24));

                        if (remainingDays < 0) {
                            console.log(`License expired for key: ${motherboardId}`);
                            return; // Skip expired license
                        }

                        // Optionally check if motherboard ID matches
                        if (motherboardId !== originalMotherboardId) {
                            console.log(`License does not match motherboard ID: ${motherboardId}`);
                            return; // Skip mismatched motherboard
                        }

                        // ✅ Add to total if valid
                        totalSupervisorCount += supervisorCount;
                    }
                } catch (e) {
                    console.error('Error decrypting license:', e);
                }
            });

            // ✅ Return total supervisor count
            callback(null, totalSupervisorCount);
        });
    });
};



const continueLogin = (username, password, res) => {
    const sqlQuery = 'SELECT * FROM users WHERE username = ?;';
    db.query(sqlQuery, [username], (err, results) => {
        // console.log(results);
        if (err) {
            console.error('Error querying database:', err);
            res.status(500).json({ message: 'Internal Server Error' });
            return;
        }
        if (results.length === 1) {
            const dbPassword = results[0].password;
            const decryptedDbPassword = decrypt(dbPassword);
            // console.log('Decrypted DB Password:', decryptedDbPassword);
            if (decryptedDbPassword !== password) {
                return res.status(401).json({ message: 'Invalid username or password' });
            }
            const user = results[0];
            checkAvailability(user.extension, (err, access) => {
                if (err) return res.status(500).json({ message: 'Internal Server Error' });

                // handle if no record found — you can set defaults
                const coreAccess = access ? access.Core : '0';
                const recordAccess = access ? access.Record : '0';
                const reportAccess = access ? access.Report : '0';

                if (recordAccess === '0') {
                    return res.status(403).json({ message: 'You do not have access to Record application.' });
                }

                const payload = {
                    id: user.id,
                    username: user.username,
                    email: user.email,
                    role: user.role,
                    password: user.password,
                    extension: user.extension,
                    core: coreAccess,
                    record: recordAccess,
                    report: reportAccess
                };



                jwt.sign(payload, 'dms', { expiresIn: '10h' }, (err, token) => {
                    if (err) {
                        console.error('Error creating JWT:', err);
                        res.status(500).json({ message: 'Internal Server Error' });
                        return;
                    }
                    const sqlCreateTable = `CREATE TABLE IF NOT EXISTS asterisk_cdr_rports.active_sessions (
                                                                                        id INT AUTO_INCREMENT PRIMARY KEY,
                                                                                        user_id INT,
                                                                                        token VARCHAR(512),
                                                                                        login_time DATETIME DEFAULT CURRENT_TIMESTAMP
                                                                                    );`
                    db.query(sqlCreateTable, (err) => {
                        if (err) {
                            console.error('Error creating active_sessions table:', err);
                            res.status(500).json({ message: 'Internal Server Error' });
                            return;
                        }

                        const checkSessionQuery = 'SELECT * FROM asterisk_cdr_rports.active_sessions WHERE user_id = ?';
                        db.query(checkSessionQuery, [user.extension], (err, sessionResults) => {
                            if (err) {
                                console.error('Error checking active sessions:', err);
                                res.status(500).json({ message: 'Internal Server Error' });
                                return;
                            }
                            if (sessionResults.length > 0) {
                                const insertSessionQuery = 'UPDATE asterisk_cdr_rports.active_sessions SET token=?, login_time = NOW() WHERE user_id=?';
                                db.query(insertSessionQuery, [token, user.extension], (err) => {
                                    if (err) {
                                        console.error('Error inserting session:', err);
                                        res.status(500).json({ message: 'Internal Server Error' });
                                        return;
                                    }

                                    const getLiveAgentLog = 'SELECT * FROM asterisk_cdr_rports.live_Supervisor_Log_Record WHERE extension = ? ORDER BY id DESC LIMIT 1';
                                    db.query(getLiveAgentLog, [user.extension], (err, liveAgentResults) => {
                                        if (err) {
                                            console.error('Error fetching live agent log:', err);
                                            return;
                                        }
                                        if (liveAgentResults.length > 0) {
                                            const updateLiveAgentLog = `UPDATE asterisk_cdr_rports.live_Supervisor_Log_Record SET status = '1', created_at = NOW() WHERE extension = ?`;
                                            db.query(updateLiveAgentLog, [user.extension], (err) => {
                                                if (err) {
                                                    console.error('Error updating live agent log:', err);
                                                    return;
                                                }
                                                // console.log('Live agent log updated successfully');
                                                res.json({ token });
                                                return;
                                            });
                                        } else {
                                            const insertLiveAgentLog = `INSERT INTO asterisk_cdr_rports.live_Supervisor_Log_Record (extension, status) VALUES (?, '1')`;
                                            db.query(insertLiveAgentLog, [user.extension], (err) => {
                                                if (err) {
                                                    console.error('Error inserting live agent log:', err);
                                                    return;
                                                }
                                                // console.log('Live agent log inserted successfully');
                                                res.json({ token });
                                                return;
                                            });
                                        }
                                    });

                                });
                            } else {
                                const insertSessionQuery = 'INSERT INTO asterisk_cdr_rports.active_sessions (user_id, token) VALUES (?, ?)';
                                db.query(insertSessionQuery, [user.extension, token], (err) => {
                                    if (err) {
                                        console.error('Error inserting session:', err);
                                        res.status(500).json({ message: 'Internal Server Error' });
                                        return;
                                    }
                                    // res.json({ token });
                                    const insertSessionQuery = 'UPDATE asterisk_cdr_rports.active_sessions SET token=?, login_time = NOW() WHERE user_id=?';
                                    db.query(insertSessionQuery, [token, user.extension], (err) => {
                                        if (err) {
                                            console.error('Error inserting session:', err);
                                            res.status(500).json({ message: 'Internal Server Error' });
                                            return;
                                        }

                                        const getLiveAgentLog = 'SELECT * FROM asterisk_cdr_rports.live_Supervisor_Log_Record WHERE extension = ? ORDER BY id DESC LIMIT 1';
                                        db.query(getLiveAgentLog, [user.extension], (err, liveAgentResults) => {
                                            if (err) {
                                                console.error('Error fetching live agent log:', err);
                                                return;
                                            }
                                            if (liveAgentResults.length > 0) {
                                                const updateLiveAgentLog = `UPDATE asterisk_cdr_rports.live_Supervisor_Log_Record SET status = '1', created_at = NOW() WHERE extension = ?`;
                                                db.query(updateLiveAgentLog, [user.extension], (err) => {
                                                    if (err) {
                                                        console.error('Error updating live agent log:', err);
                                                        return;
                                                    }
                                                    // console.log('Live agent log updated successfully');
                                                    res.json({ token });
                                                    return;
                                                });
                                            } else {
                                                const insertLiveAgentLog = `INSERT INTO asterisk_cdr_rports.live_Supervisor_Log_Record (extension, status) VALUES (?, '1')`;
                                                db.query(insertLiveAgentLog, [user.extension], (err) => {
                                                    if (err) {
                                                        console.error('Error inserting live agent log:', err);
                                                        return;
                                                    }
                                                    // console.log('Live agent log inserted successfully');
                                                    res.json({ token });
                                                    return;
                                                });
                                            }
                                        });

                                    });
                                });
                            }
                        });
                    });
                });
            });

        } else {
            res.status(401).json({ message: 'Invalid username or password' });
        }
    });

}

router.post('/login', (req, res) => {
    const { username, password } = req.body;
    var login_count = 0;
    var licence_count = 0;

    const updateSaftyMode = `SET SQL_SAFE_UPDATES = 0;`
    db.query(updateSaftyMode, (err) => {
        if (err) {
            console.error('Error setting SQL_SAFE_UPDATES:', err);
            res.status(500).json({ message: 'Internal Server Error' });
            return;
        }

        const checkUserCategory = `SELECT role FROM asterisk_cdr_rports.users WHERE username = ? ;`
        db.query(checkUserCategory, [username], (err, categoryResults) => {
            if (err) {
                console.error('Error checking user category:', err);
                res.status(500).json({ message: 'Internal Server Error' });
                return;
            }
            console.log('User category results:', categoryResults);
            if (categoryResults.length === 0) {
                return res.status(401).json({ message: 'Invalid username or password' });
            }
            if (categoryResults[0].role === 'agent') {
                return res.status(403).json({ message: 'Agents are not allowed to login here.' });
            }

            const createLiveAgentLogTable = `CREATE TABLE IF NOT EXISTS asterisk_cdr_rports.live_Supervisor_Log_Record (id INT(11) NOT NULL AUTO_INCREMENT,
                                                            extension VARCHAR(10) DEFAULT NULL,
                                                            status TINYINT(1) DEFAULT NULL,
                                                            created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
                                                            PRIMARY KEY (id));`

            db.query(createLiveAgentLogTable, (err) => {
                if (err) {
                    console.error('Error creating live_Supervisor_Log_Record table:', err);
                    res.status(500).json({ message: 'Internal Server Error' });
                    return;
                }

                const checkAvailabilityQuery = `SELECT MAX(login_count) AS login_count
                                                FROM (
                                                    SELECT COUNT(id) AS login_count 
                                                    FROM asterisk_cdr_rports.live_Supervisor_Log_Report 
                                                    WHERE status = 1

                                                    UNION ALL

                                                    SELECT COUNT(id) AS login_count 
                                                    FROM asterisk_cdr_rports.live_Supervisor_Log_Record 
                                                    WHERE status = 1

                                                    UNION ALL

                                                    SELECT COUNT(id) AS login_count 
                                                    FROM asterisk_cdr_rports.live_Supervisor_Log_Core 
                                                    WHERE status = 1
                                                ) AS counts;
                                                `;
                db.query(checkAvailabilityQuery, (err, availabilityResults) => {
                    if (err) {
                        console.error('Error checking login availability:', err);
                        res.status(500).json({ message: 'Internal Server Error' });
                        return;
                    }
                    login_count = availabilityResults[0].login_count;
                    // console.log('Current login count:', login_count);

                    getLicenseData((err, totalSupervisorCount) => {
                        if (err) {
                            console.error('Error getting license data:', err);
                            res.status(500).json({ message: 'Internal Server Error' });
                            return;
                        }
                        licence_count = parseInt(totalSupervisorCount, 10);
                        console.log('Licence count from license data:', licence_count);

                        const getExtension = `SELECT extension FROM asterisk_cdr_rports.users WHERE username = ? ;`;
                        db.query(getExtension, [username], (err, extensionResults) => {
                            if (err) {
                                console.error('Error getting extension:', err);
                                res.status(500).json({ message: 'Internal Server Error' });
                                return;
                            }
                            if (extensionResults.length === 0) {
                                return res.status(401).json({ message: 'Invalid username or password' });
                            }
                            const userExtension = extensionResults[0].extension;

                            if (login_count >= licence_count) {
                                const checkValidUser = `SELECT status 
                                                    FROM asterisk_cdr_rports.live_Supervisor_Log_Report 
                                                    WHERE extension = ?

                                                    UNION

                                                    SELECT status 
                                                    FROM asterisk_cdr_rports.live_Supervisor_Log_Record 
                                                    WHERE extension = ?

                                                    UNION

                                                    SELECT status 
                                                    FROM asterisk_cdr_rports.live_Supervisor_Log_Core 
                                                    WHERE extension = ?;`;
                                db.query(checkValidUser, [userExtension, userExtension, userExtension], (err, validUserResults) => {
                                    if (err) {
                                        console.error('Error checking valid user:', err);
                                        res.status(500).json({ message: 'Internal Server Error' });
                                        return;
                                    }

                                    if (validUserResults.length === 0 || validUserResults[0].status === 0) {
                                        return res.status(403).json({ message: 'Login limit reached. Please contact administrator.' });
                                    }
                                    continueLogin(username, password, res);
                                });
                            } else {
                                continueLogin(username, password, res);
                            }
                        });
                    });
                });
            });
        });
    });
});

module.exports = router;
