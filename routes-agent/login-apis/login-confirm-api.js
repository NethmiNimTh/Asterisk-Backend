const express = require('express');
const router = express.Router();
const jwt = require('jsonwebtoken');
const db = require('./../../db');
const { use } = require('react');
const decrypt = require('./veryfy-token').decrypt;
const encrypt = require('./veryfy-token').encrypt;
const { exec } = require("child_process");
const { get } = require('http');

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
            let totalInboundCount = 0;
            let totalOutboundCount = 0;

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
                        const inboundCount = Number(decryptedKey.substring(startPos + 20, startPos + 24));
                        const outboundCount = Number(decryptedKey.substring(startPos + 24, startPos + 28));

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

                        // Add to total if valid
                        totalInboundCount += inboundCount;
                        totalOutboundCount += outboundCount;
                    }
                } catch (e) {
                    console.error('Error decrypting license:', e);
                }
            });

            callback(null, totalInboundCount, totalOutboundCount);
        });
    });
};

const checkAgentCategory = (username, callback) => {
    const checkStatus = `SELECT A.inbound, A.outbound FROM asterisk_cdr_rports.agent_Application_Access A 
                            LEFT JOIN asterisk_cdr_rports.users U ON A.extension = U.extension
                            WHERE U.username = ?;`;
    db.query(checkStatus, [username], (err, results) => {
        if (err) {
            console.error('Error checking agent category:', err);
            return callback(err);
        }
        if (results.length === 0) {
            return callback('No valid user');
        }
        // console.log('here');
        const checkInbound = parseInt(results[0].inbound, 10);
        const checkOutbound = parseInt(results[0].outbound, 10);
        let agent_category = '';

        if (checkInbound === 1 && checkOutbound === 1) {
            agent_category = 0;
            callback(null, agent_category);
        } else if (checkInbound === 1 && checkOutbound === 0) {
            agent_category = 1;
            callback(null, agent_category);
        } else if (checkInbound === 0 && checkOutbound === 1) {
            agent_category = 2;
            callback(null, agent_category);
        } else {
            agent_category = 3;
            callback(null, agent_category);
        }

    });
};

const licenseValidation = (extension, inbound_licence_count, outbound_licence_count, agentCategory, callback) => {

    const createSqlInTable = `CREATE TABLE IF NOT EXISTS asterisk_cdr_rports.live_Agent_Log_Inbound (
                                id INT(11) NOT NULL AUTO_INCREMENT,
                                extension VARCHAR(10) DEFAULT NULL,
                                status TINYINT(1) DEFAULT NULL,
                                created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
                                PRIMARY KEY (id)
                            );`

    const createSqlOutTable = `CREATE TABLE IF NOT EXISTS asterisk_cdr_rports.live_Agent_Log_Outbound (
                                id INT(11) NOT NULL AUTO_INCREMENT,
                                extension VARCHAR(10) DEFAULT NULL,
                                status TINYINT(1) DEFAULT NULL,
                                created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
                                PRIMARY KEY (id)
                            );`

    db.query(createSqlInTable, (err, resultIn) => {
        if (err) {
            console.error('Internal Server Error ', err);
            return callback(err);
        }
        db.query(createSqlOutTable, (err, resultOut) => {
            if (err) {
                console.error('Internal Server Error ', err);
                return callback(err);
            }
            const checkInboundTable = `SELECT COUNT(id) AS inboundLoggedCount FROM asterisk_cdr_rports.live_Agent_Log_Inbound WHERE status = '1'  AND NOT extension = ?;`;
            db.query(checkInboundTable, [extension], (err, result) => {
                if (err) {
                    console.error('Internal Server Error ', err);
                    return callback(err);
                }
                const loggedInboundCount = result[0].inboundLoggedCount;

                const checkOutboundTable = `SELECT COUNT(id) AS outboundLoggedCount FROM asterisk_cdr_rports.live_Agent_Log_Outbound WHERE status = '1'  AND NOT extension = ?;`;
                db.query(checkOutboundTable, [extension], (err, result) => {
                    if (err) {
                        console.error('Internal Server Error ', err);
                        return callback(err);
                    }

                    const loggedOutboundCount = result[0].outboundLoggedCount;

                    console.log('Inbound count ', loggedInboundCount, ' OutboundCount ', loggedOutboundCount);
                    let responseCode = ''

                    if (agentCategory === 0) {
                        if (loggedInboundCount < inbound_licence_count && loggedOutboundCount < outbound_licence_count) {
                            responseCode = 10;
                            callback(null, responseCode);
                        } else if (loggedInboundCount < inbound_licence_count && loggedOutboundCount >= outbound_licence_count) {
                            responseCode = 11;
                            callback(null, responseCode);
                        } else if (loggedInboundCount >= inbound_licence_count && loggedOutboundCount < outbound_licence_count) {
                            responseCode = 12;
                            callback(null, responseCode);
                        } else if (loggedInboundCount >= inbound_licence_count && loggedOutboundCount >= outbound_licence_count) {
                            return callback({ status: 403, message: 'Login limit reached. Please contact administrator.' });
                        } else {
                            return callback({ status: 500, message: 'Internal Server Error - Error Code: 0X0006' });
                        }
                    } else if (agentCategory === 1) {
                        if (loggedInboundCount < inbound_licence_count) {
                            responseCode = 13;
                            callback(null, responseCode);
                        } else if (loggedInboundCount >= inbound_licence_count) {
                            return callback({ status: 403, message: 'Login limit reached. Please contact administrator.' });
                        } else {
                            return callback({ status: 500, message: 'Internal Server Error - Error Code: 0X0006' });
                        }
                    } else if (agentCategory === 2) {
                        if (loggedOutboundCount < outbound_licence_count) {
                            responseCode = 14;
                            callback(null, responseCode);
                        } else if (loggedOutboundCount >= outbound_licence_count) {
                            return callback({ status: 403, message: 'Login limit reached. Please contact administrator.' });
                        } else {
                            return callback({ status: 500, message: 'Internal Server Error - Error Code: 0X0006' });
                        }
                    } else {
                        return callback({ status: 401, message: 'Invalid username or password' });
                    }
                });
            });
        });
    });
}


const loginFunction = (username, password, userLicenseDatabase, callback) => {

    // console.log(username, password, callback);
    const sqlQuery = 'SELECT * FROM users WHERE username = ?;';
    db.query(sqlQuery, [username], (err, results) => {
        // console.log(results);
        if (err) {
            console.error('Error querying database:', err);
            return callback({ status: 500, message: 'Internal Server Error - Error Code: 0X0006' });
        }
        if (results.length === 1) {
            const dbPassword = results[0].password;
            const decryptedDbPassword = decrypt(dbPassword);
            // console.log('Decrypted DB Password:', decryptedDbPassword);
            if (decryptedDbPassword !== password) {
                return callback({ status: 401, message: 'Invalid username or password' });
            }
            const user = results[0];
            const payload = {
                id: user.id,
                username: user.username,
                email: user.email,
                role: user.role,
                password: user.password,
                extension: user.extension,
                agentType: userLicenseDatabase,
            };
            console.log('Payloadn', payload);
            const extensionBoth = user.extension;
            jwt.sign(payload, 'dms', { expiresIn: '10h' }, (err, token) => {
                if (err) {
                    console.error('Error creating JWT:', err);
                    return callback({ status: 500, message: 'Internal Server Error - Error Code: 0X0006' });
                }
                const tokenBoth = token;
                const sqlCreateTable = `CREATE TABLE IF NOT EXISTS asterisk_cdr_rports.active_sessions (
                    id INT AUTO_INCREMENT PRIMARY KEY,
                    user_id INT,
                    token VARCHAR(512),
                    login_time DATETIME DEFAULT CURRENT_TIMESTAMP
                );`
                db.query(sqlCreateTable, (err) => {
                    if (err) {
                        console.error('Error creating active_sessions table:', err);
                        return callback({ status: 500, message: 'Internal Server Error - Error Code: 0X0006' });
                    }

                    const checkSessionQuery = 'SELECT * FROM asterisk_cdr_rports.active_sessions WHERE user_id = ?';
                    db.query(checkSessionQuery, [user.extension], (err, sessionResults) => {
                        if (err) {
                            console.error('Error checking active sessions:', err);
                            return callback({ status: 500, message: 'Internal Server Error - Error Code: 0X0006' });
                        }
                        const sessionResultLength = sessionResults.length;
                        let dataTable = '';
                        if (userLicenseDatabase === 13) {
                            dataTable = 'live_Agent_Log_Inbound';
                        } else if (userLicenseDatabase === 14) {
                            dataTable = 'live_Agent_Log_Outbound';
                        } else if (userLicenseDatabase === 11) {
                            // Available for Inbound
                            dataTable = 'live_Agent_Log_Inbound';
                        } else if (userLicenseDatabase === 12) {
                            // Available for Outbound
                            dataTable = 'live_Agent_Log_Outbound';
                        } else if (userLicenseDatabase === 10) {
                            inboundOutboundLogin(tokenBoth, extensionBoth, sessionResultLength, (err, result) => {
                                if (err) {
                                    console.error('Error checking agent category:', err);
                                    return callback({ status: 500, message: 'Internal Server Error - Error Code: 0X0006' });
                                }
                            });
                            console.log('fix');
                        }

                        if (sessionResults.length > 0) {
                            const insertSessionQuery = 'UPDATE asterisk_cdr_rports.active_sessions SET token=?, login_time = NOW() WHERE user_id=?';
                            db.query(insertSessionQuery, [token, user.extension], (err) => {
                                if (err) {
                                    console.error('Error inserting session:', err);
                                    return callback({ status: 500, message: 'Internal Server Error - Error Code: 0X0006' });
                                }

                                const getLiveAgentLog = `SELECT * FROM asterisk_cdr_rports.${dataTable} WHERE extension = ? ORDER BY id DESC LIMIT 1`;
                                db.query(getLiveAgentLog, [user.extension], (err, liveAgentResults) => {
                                    if (err) {
                                        console.error('Error fetching live agent log Z:', err);
                                        return;
                                    }
                                    if (liveAgentResults.length > 0) {
                                        const updateLiveAgentLog = `UPDATE asterisk_cdr_rports.${dataTable} SET status = '1', created_at = NOW() WHERE extension = ?`;
                                        db.query(updateLiveAgentLog, [user.extension], (err) => {
                                            if (err) {
                                                console.error('Error updating live agent log:', err);
                                                return;
                                            }
                                            // console.log('Live agent log updated successfully');
                                            // res.json({ token });
                                            callback(null, token)

                                        });
                                    } else {
                                        const insertLiveAgentLog = `INSERT INTO asterisk_cdr_rports.${dataTable} (extension, status) VALUES (?, '1')`;
                                        db.query(insertLiveAgentLog, [user.extension], (err) => {
                                            if (err) {
                                                console.error('Error inserting live agent log:', err);
                                                return;
                                            }
                                            // console.log('Live agent log inserted successfully');
                                            callback(null, token)
                                        });
                                    }
                                });

                            });
                        } else {
                            const insertSessionQuery = 'INSERT INTO asterisk_cdr_rports.active_sessions (user_id, token) VALUES (?, ?)';
                            db.query(insertSessionQuery, [user.extension, token], (err) => {
                                if (err) {
                                    console.error('Error inserting session:', err);
                                    return callback({ status: 500, message: 'Internal Server Error - Error Code: 0X0006' });
                                }
                                // res.json({ token });
                                const insertSessionQuery = 'UPDATE asterisk_cdr_rports.active_sessions SET token=?, login_time = NOW() WHERE user_id=?';
                                db.query(insertSessionQuery, [token, user.extension], (err) => {
                                    if (err) {
                                        console.error('Error inserting session:', err);
                                        return callback({ status: 500, message: 'Internal Server Error - Error Code: 0X0006' });
                                    }

                                    const getLiveAgentLog = 'SELECT * FROM asterisk_cdr_rports.live_Agent_Log WHERE extension = ? ORDER BY id DESC LIMIT 1';
                                    db.query(getLiveAgentLog, [user.extension], (err, liveAgentResults) => {
                                        if (err) {
                                            console.error('Error fetching live agent log Y:', err);
                                            return;
                                        }
                                        if (liveAgentResults.length > 0) {
                                            const updateLiveAgentLog = `UPDATE asterisk_cdr_rports.live_Agent_Log SET status = '1', created_at = NOW() WHERE extension = ?`;
                                            db.query(updateLiveAgentLog, [user.extension], (err) => {
                                                if (err) {
                                                    console.error('Error updating live agent log:', err);
                                                    return;
                                                }
                                                // console.log('Live agent log updated successfully');
                                                callback(null, token)
                                            });
                                        } else {
                                            const insertLiveAgentLog = `INSERT INTO asterisk_cdr_rports.live_Agent_Log (extension, status) VALUES (?, '1')`;
                                            db.query(insertLiveAgentLog, [user.extension], (err) => {
                                                if (err) {
                                                    console.error('Error inserting live agent log:', err);
                                                    return;
                                                }
                                                // console.log('Live agent log inserted successfully');
                                                callback(null, token)
                                            });
                                        }
                                    });

                                });
                            });
                        }
                    });
                });
            });
        } else {
            callback({ status: 401, message: 'Invalid username or password' });
        }
    });
}

const loginFunctionBoth = (username, password, userLicenseDatabase, callback) => {

    // console.log(username, password, callback);
    const sqlQuery = 'SELECT * FROM users WHERE username = ?;';
    db.query(sqlQuery, [username], (err, results) => {
        // console.log(results);
        if (err) {
            console.error('Error querying database:', err);
            return callback({ status: 500, message: 'Internal Server Error - Error Code: 0X0006' });
        }
        if (results.length === 1) {
            const dbPassword = results[0].password;
            const decryptedDbPassword = decrypt(dbPassword);
            // console.log('Decrypted DB Password:', decryptedDbPassword);
            if (decryptedDbPassword !== password) {
                return callback({ status: 401, message: 'Invalid username or password' });
            }
            const user = results[0];
            const payload = {
                id: user.id,
                username: user.username,
                email: user.email,
                role: user.role,
                password: user.password,
                extension: user.extension,
                agentType: userLicenseDatabase,
            };
            console.log('Payloadn', payload);
            const extensionBoth = user.extension;
            jwt.sign(payload, 'dms', { expiresIn: '10h' }, (err, token) => {
                if (err) {
                    console.error('Error creating JWT:', err);
                    return callback({ status: 500, message: 'Internal Server Error - Error Code: 0X0006' });
                }
                const tokenBoth = token;
                const sqlCreateTable = `CREATE TABLE IF NOT EXISTS asterisk_cdr_rports.active_sessions (
                    id INT AUTO_INCREMENT PRIMARY KEY,
                    user_id INT,
                    token VARCHAR(512),
                    login_time DATETIME DEFAULT CURRENT_TIMESTAMP
                );`
                db.query(sqlCreateTable, (err) => {
                    if (err) {
                        console.error('Error creating active_sessions table:', err);
                        return callback({ status: 500, message: 'Internal Server Error - Error Code: 0X0006' });
                    }

                    const checkSessionQuery = 'SELECT * FROM asterisk_cdr_rports.active_sessions WHERE user_id = ?';
                    db.query(checkSessionQuery, [user.extension], (err, sessionResults) => {
                        if (err) {
                            console.error('Error checking active sessions:', err);
                            return callback({ status: 500, message: 'Internal Server Error - Error Code: 0X0006' });
                        }
                        const sessionResultLength = sessionResults.length;
                        let dataTable = '';
                        if (userLicenseDatabase === 11) {
                            // Available for Inbound and get response from fronend
                            dataTable = 'live_Agent_Log_Inbound';
                        } else if (userLicenseDatabase === 12) {
                            // Available for Outbound
                            dataTable = 'live_Agent_Log_Outbound';
                        } else if (userLicenseDatabase === 10) {
                            inboundOutboundLogin(tokenBoth, extensionBoth, sessionResultLength, (err, result) => {
                                if (err) {
                                    console.error('Error checking agent category:', err);
                                    return callback({ status: 500, message: 'Internal Server Error - Error Code: 0X0006' });
                                }
                                const tokenNew = result;
                                console.log('Check he4re');
                                return callback(null, tokenNew);

                            });
                        }

                        if (sessionResults.length > 0) {
                            const insertSessionQuery = 'UPDATE asterisk_cdr_rports.active_sessions SET token=?, login_time = NOW() WHERE user_id=?';
                            db.query(insertSessionQuery, [token, user.extension], (err) => {
                                if (err) {
                                    console.error('Error inserting session:', err);
                                    return callback({ status: 500, message: 'Internal Server Error - Error Code: 0X0006' });
                                }

                                const getLiveAgentLog = `SELECT * FROM asterisk_cdr_rports.${dataTable} WHERE extension = ? ORDER BY id DESC LIMIT 1`;
                                db.query(getLiveAgentLog, [user.extension], (err, liveAgentResults) => {
                                    if (err) {
                                        console.error('Error fetching live agent log X:', err);
                                        return;
                                    }
                                    if (liveAgentResults.length > 0) {
                                        const updateLiveAgentLog = `UPDATE asterisk_cdr_rports.${dataTable} SET status = '1', created_at = NOW() WHERE extension = ?`;
                                        db.query(updateLiveAgentLog, [user.extension], (err) => {
                                            if (err) {
                                                console.error('Error updating live agent log:', err);
                                                return;
                                            }
                                            // console.log('Live agent log updated successfully');
                                            // res.json({ token });
                                            callback(null, token)

                                        });
                                    } else {
                                        const insertLiveAgentLog = `INSERT INTO asterisk_cdr_rports.${dataTable} (extension, status) VALUES (?, '1')`;
                                        db.query(insertLiveAgentLog, [user.extension], (err) => {
                                            if (err) {
                                                console.error('Error inserting live agent log:', err);
                                                return;
                                            }
                                            // console.log('Live agent log inserted successfully');
                                            callback(null, token)
                                        });
                                    }
                                });

                            });
                        } else {
                            const insertSessionQuery = 'INSERT INTO asterisk_cdr_rports.active_sessions (user_id, token) VALUES (?, ?)';
                            db.query(insertSessionQuery, [user.extension, token], (err) => {
                                if (err) {
                                    console.error('Error inserting session:', err);
                                    return callback({ status: 500, message: 'Internal Server Error' });
                                }
                                // res.json({ token });
                                const insertSessionQuery = 'UPDATE asterisk_cdr_rports.active_sessions SET token=?, login_time = NOW() WHERE user_id=?';
                                db.query(insertSessionQuery, [token, user.extension], (err) => {
                                    if (err) {
                                        console.error('Error inserting session:', err);
                                        return callback({ status: 500, message: 'Internal Server Error - Error Code: 0X0006' });
                                    }

                                    const getLiveAgentLog = 'SELECT * FROM asterisk_cdr_rports.live_Agent_Log WHERE extension = ? ORDER BY id DESC LIMIT 1';
                                    db.query(getLiveAgentLog, [user.extension], (err, liveAgentResults) => {
                                        if (err) {
                                            console.error('Error fetching live agent log L:', err);
                                            return;
                                        }
                                        if (liveAgentResults.length > 0) {
                                            const updateLiveAgentLog = `UPDATE asterisk_cdr_rports.live_Agent_Log SET status = '1', created_at = NOW() WHERE extension = ?`;
                                            db.query(updateLiveAgentLog, [user.extension], (err) => {
                                                if (err) {
                                                    console.error('Error updating live agent log:', err);
                                                    return;
                                                }
                                                // console.log('Live agent log updated successfully');
                                                callback(null, token)
                                            });
                                        } else {
                                            const insertLiveAgentLog = `INSERT INTO asterisk_cdr_rports.live_Agent_Log (extension, status) VALUES (?, '1')`;
                                            db.query(insertLiveAgentLog, [user.extension], (err) => {
                                                if (err) {
                                                    console.error('Error inserting live agent log:', err);
                                                    return;
                                                }
                                                // console.log('Live agent log inserted successfully');
                                                callback(null, token)
                                            });
                                        }
                                    });

                                });
                            });
                        }
                    });
                });
            });
        } else {
            return callback({ status: 401, message: 'Invalid username or password' });
        }
    });
}

const inboundOutboundLogin = (token, extension, sessionResultLength, callback) => {
    console.log('OK');
    if (sessionResultLength > 0) {
        const insertSessionQuery = 'UPDATE asterisk_cdr_rports.active_sessions SET token=?, login_time = NOW() WHERE user_id=?';
        db.query(insertSessionQuery, [token, extension], (err) => {
            if (err) {
                console.error('Error inserting session:', err);
                return callback({ status: 500, message: 'Internal Server Error - Error Code: 0X0006' });
            }

            const getLiveAgentLog = `SELECT * FROM asterisk_cdr_rports.live_Agent_Log_Inbound WHERE extension = ? ORDER BY id DESC LIMIT 1`;
            db.query(getLiveAgentLog, [extension], (err, liveAgentResults) => {
                if (err) {
                    console.error('Error fetching live agent log inbound:', err);
                    return;
                }
                if (liveAgentResults.length > 0) {
                    const updateLiveAgentLog = `UPDATE asterisk_cdr_rports.live_Agent_Log_Inbound SET status = '1', created_at = NOW() WHERE extension = ?`;
                    db.query(updateLiveAgentLog, [extension], (err) => {
                        if (err) {
                            console.error('Error updating live agent log:', err);
                            return;
                        }
                        const getLiveAgentLog = `SELECT * FROM asterisk_cdr_rports.live_Agent_Log_Outbound WHERE extension = ? ORDER BY id DESC LIMIT 1`;
                        db.query(getLiveAgentLog, [extension], (err, liveAgentResultsB) => {
                            if (err) {
                                console.error('Error fetching live agent log outbound :', err);
                                return;
                            }
                            if (liveAgentResultsB.length > 0) {
                                const updateLiveAgentLog = `UPDATE asterisk_cdr_rports.live_Agent_Log_Outbound SET status = '1', created_at = NOW() WHERE extension = ?`;
                                db.query(updateLiveAgentLog, [extension], (err) => {
                                    if (err) {
                                        console.error('Error updating live agent log:', err);
                                        return;
                                    }
                                    callback(null, token);
                                });
                            } else {
                                const insertLiveAgentLog = `INSERT INTO asterisk_cdr_rports.live_Agent_Log_Outbound (extension, status) VALUES (?, '1')`;
                                db.query(insertLiveAgentLog, [extension], (err) => {
                                    if (err) {
                                        console.error('Error inserting live agent log:', err);
                                        return;
                                    }
                                    // console.log('Live agent log inserted successfully');
                                    callback(null, token)
                                });
                            }
                        });
                    });
                } else {
                    const insertLiveAgentLog = `INSERT INTO asterisk_cdr_rports.live_Agent_Log_Inbound (extension, status) VALUES (?, '1')`;
                    db.query(insertLiveAgentLog, [extension], (err) => {
                        if (err) {
                            console.error('Error inserting live agent log:', err);
                            return;
                        }
                        const getLiveAgentLog = `SELECT * FROM asterisk_cdr_rports.live_Agent_Log_Outbound WHERE extension = ? ORDER BY id DESC LIMIT 1`;
                        db.query(getLiveAgentLog, [extension], (err, liveAgentResultsB) => {
                            if (err) {
                                console.error('Error fetching live agent log Outbound:', err);
                                return;
                            }
                            if (liveAgentResultsB.length > 0) {
                                const updateLiveAgentLog = `UPDATE asterisk_cdr_rports.live_Agent_Log_Outbound SET status = '1', created_at = NOW() WHERE extension = ?`;
                                db.query(updateLiveAgentLog, [extension], (err) => {
                                    if (err) {
                                        console.error('Error updating live agent log:', err);
                                        return;
                                    }
                                    callback(null, token);
                                });
                            } else {
                                const insertLiveAgentLog = `INSERT INTO asterisk_cdr_rports.live_Agent_Log_Outbound (extension, status) VALUES (?, '1')`;
                                db.query(insertLiveAgentLog, [extension], (err) => {
                                    if (err) {
                                        console.error('Error inserting live agent log:', err);
                                        return;
                                    }
                                    // console.log('Live agent log inserted successfully');
                                    callback(null, token)
                                });
                            }
                        });
                    });
                }
            });
        });
    } else {
        const insertSessionQuery = 'INSERT INTO asterisk_cdr_rports.active_sessions (user_id, token) VALUES (?, ?)';
        db.query(insertSessionQuery, [extension, token], (err) => {
            if (err) {
                console.error('Error inserting session:', err);
                return callback({ status: 500, message: 'Internal Server Error - Error Code: 0X0006' });
            }
            // res.json({ token });
            const getLiveAgentLog = `SELECT * FROM asterisk_cdr_rports.live_Agent_Log_Inbound WHERE extension = ? ORDER BY id DESC LIMIT 1`;
            db.query(getLiveAgentLog, [extension], (err, liveAgentResults) => {
                if (err) {
                    console.error('Error fetching live agent log Inbound :', err);
                    return;
                }
                if (liveAgentResults.length > 0) {
                    const updateLiveAgentLog = `UPDATE asterisk_cdr_rports.live_Agent_Log_Inbound SET status = '1', created_at = NOW() WHERE extension = ?`;
                    db.query(updateLiveAgentLog, [extension], (err) => {
                        if (err) {
                            console.error('Error updating live agent log:', err);
                            return;
                        }
                        const getLiveAgentLog = `SELECT * FROM asterisk_cdr_rports.live_Agent_Log_Outbound WHERE extension = ? ORDER BY id DESC LIMIT 1`;
                        db.query(getLiveAgentLog, [extension], (err, liveAgentResultsB) => {
                            if (err) {
                                console.error('Error fetching live agent log Outbound:', err);
                                return;
                            }
                            if (liveAgentResultsB.length > 0) {
                                const updateLiveAgentLog = `UPDATE asterisk_cdr_rports.live_Agent_Log_Outbound SET status = '1', created_at = NOW() WHERE extension = ?`;
                                db.query(updateLiveAgentLog, [extension], (err) => {
                                    if (err) {
                                        console.error('Error updating live agent log outbound C:', err);
                                        return;
                                    }
                                    callback(null, token);
                                });
                            } else {
                                const insertLiveAgentLog = `INSERT INTO asterisk_cdr_rports.live_Agent_Log_Outbound (extension, status) VALUES (?, '1')`;
                                db.query(insertLiveAgentLog, [extension], (err) => {
                                    if (err) {
                                        console.error('Error inserting live agent log outbound D:', err);
                                        return;
                                    }
                                    // console.log('Live agent log inserted successfully');
                                    callback(null, token)
                                });
                            }
                        });
                    });
                } else {
                    const insertLiveAgentLog = `INSERT INTO asterisk_cdr_rports.live_Agent_Log_Inbound (extension, status) VALUES (?, '1')`;
                    db.query(insertLiveAgentLog, [extension], (err) => {
                        if (err) {
                            console.error('Error inserting live agent log E :', err);
                            return;
                        }
                        const getLiveAgentLog = `SELECT * FROM asterisk_cdr_rports.live_Agent_Log_Outbound WHERE extension = ? ORDER BY id DESC LIMIT 1`;
                        db.query(getLiveAgentLog, [extension], (err, liveAgentResultsB) => {
                            if (err) {
                                console.error('Error fetching live agent log F :', err);
                                return;
                            }
                            if (liveAgentResultsB.length > 0) {
                                const updateLiveAgentLog = `UPDATE asterisk_cdr_rports.live_Agent_Log_Outbound SET status = '1', created_at = NOW() WHERE extension = ?`;
                                db.query(updateLiveAgentLog, [extension], (err) => {
                                    if (err) {
                                        console.error('Error updating live agent log G :', err);
                                        return;
                                    }
                                    callback(null, token);
                                });
                            } else {
                                const insertLiveAgentLog = `INSERT INTO asterisk_cdr_rports.live_Agent_Log_Outbound (extension, status) VALUES (?, '1')`;
                                db.query(insertLiveAgentLog, [extension], (err) => {
                                    if (err) {
                                        console.error('Error inserting live agent log H :', err);
                                        return;
                                    }
                                    // console.log('Live agent log inserted successfully');
                                    callback(null, token)
                                });
                            }
                        });
                    });
                }
            });
        });
    }
}

router.post('/loginConfirm', (req, res) => {
    const { username, password } = req.body;
    var login_count = 0;
    var inbound_licence_count = 0;
    var outbound_licence_count = 0;
    var agentCategory = 4;

    const sqlQuery = 'SELECT * FROM users WHERE username = ?;';
    db.query(sqlQuery, [username], (err, results) => {
        // console.log(results);
        if (err) {
            console.error('Error querying database:', err);
            res.status(500).json({ message: 'Internal Server Error' });
            return;
        }
        if (results.length === 1) {
            const extension = results[0].extension;
            getLicenseData((err, totalInboundCount, totalOutboundCount) => {
                if (err) {
                    console.error('Error getting license data:', err);
                    res.status(500).json({ message: 'Internal Server Error' });
                    return;
                }
                inbound_licence_count = parseInt(totalInboundCount, 10);
                outbound_licence_count = parseInt(totalOutboundCount, 10);
                checkAgentCategory(username, (err, agent_category) => {
                    if (err) {
                        console.error('Error checking agent category:', err);
                        res.status(500).json({ message: 'Internal Server Error' });
                        return;
                    }
                    console.log('Agent category:', agent_category);
                    agentCategory = agent_category;
                    licenseValidation(extension, inbound_licence_count, outbound_licence_count, agentCategory, (err, result) => {
                        if (err) {
                            console.error('License validation error:', err);
                            return res.status(403).json({ message: 'License validation failed' });
                        }
                        console.log('License validation success:', result);
                        var userLicenseDatabase = result;
                        if (userLicenseDatabase === 11) {
                            agentCategory === 1
                        } else if (userLicenseDatabase === 11) {
                            agentCategory === 2
                        }
                        if (agentCategory === 0) {
                            console.log('X');
                            loginFunctionBoth(username, password, userLicenseDatabase, (err, result) => {
                                if (err) {
                                    console.error('License validation error:', err);
                                    return res.status(403).json({ message: 'License validation failed - Error Code: 0X0007' });
                                }
                                const token = result;
                                console.log('Y');
                                res.json({ token });
                            });
                        }
                        else if (agentCategory === 1 || agentCategory === 2) {
                            loginFunction(username, password, userLicenseDatabase, (err, result) => {
                                if (err) {
                                    console.error('License validation error:', err);
                                    return res.status(403).json({ message: 'License validation failed - Error Code: 0X0007' });
                                }
                                const token = result;
                                res.json({ token });
                            });
                        } else {
                            return res.status(403).json({ message: 'License validation failed' });
                        }
                    });
                });
                return;
            });
        } else {
            return res.status(401).json({ message: 'Invalid username or password' });
        }
    });
});

module.exports = router;
