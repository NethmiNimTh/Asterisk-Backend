const express = require('express');
const router = express.Router();
const mysql = require('mysql');
const { formatDate } = require('../../format-date');

require('dotenv').config();


// Create a MySQL connection pool
const db = require('../../db');
const multer = require('multer');

// Promisified db.query function to handle asynchronous requests
const queryAsync = (query, params) => {
    return new Promise((resolve, reject) => {
        db.query(query, params, (error, results) => {
            if (error) return reject(error);
            resolve(results);
        });
    });
};

// get extensions data
router.post('/postLogoutReasons', async (req, res) => {

    const { agent_id, logout_reason_id, loginReasonId, uniqueId } = req.body;
    let dbId = req.body.agentStatusId;
    console.log(' contac data ', agent_id, ' ', logout_reason_id, ' ', dbId);
    const postLogoutReasons = `
    UPDATE asterisk_agent.login_status SET logOutTime = NOW(), reason = ?
WHERE user= ? ORDER BY id DESC LIMIT 1;;
    `

    const sqlInsertAgentStatus = "INSERT INTO asterisk_agent.agent_status (user, reason, status, uniqueId) VALUES (?,?,?,?); ";

    // const getLogingTime = `select readyTime from asterisk_agent.agent_status where id = ?;`;
    // const getReadyTime = `select notReadyTime from asterisk_agent.agent_status where id = ?;`;

    // const sqlUpdateAgentStatus = `UPDATE asterisk_agent.agent_status set park_time=? where id = ?; `;

    try {
        const result1 = await queryAsync(postLogoutReasons, [logout_reason_id, agent_id]);

        const result5 = await queryAsync(sqlInsertAgentStatus, [agent_id, 'logOut', 'notReady', uniqueId]);

        // console.log(dbId);
        // const result2 = await queryAsync(getLogingTime, [dbId]);
        // dbId += 1;
        // console.log(dbId);
        // const result3 = await queryAsync(getReadyTime, [dbId]);
        // dbId -= 1;
        // console.log(dbId);
        // // Calculate the time difference in seconds
        // const loginTime = new Date(result2[0].readyTime);
        // const readyTime = new Date(result3[0].notReadyTime);
        // const timeDiffInSeconds = Math.floor((readyTime - loginTime) / 1000);

        // console.log('Time difference in seconds:', timeDiffInSeconds);


        // const result4 = await queryAsync(sqlUpdateAgentStatus, [timeDiffInSeconds,dbId]);

        const updateLiveAgentInLog = `UPDATE asterisk_cdr_rports.live_Agent_Log_Inbound SET status = '0', created_at = NOW() WHERE extension = ? ;`;
        db.query(updateLiveAgentInLog, [agent_id], (err, result) => {
            if (err) {
                console.error('Error updating live_Agent_Log:', err);
                return res.status(500).json({ message: 'Failed to update live_Agent_Log', error: err.message });
            }
            const updateLiveAgentOuLog = `UPDATE asterisk_cdr_rports.live_Agent_Log_Outbound SET status = '0', created_at = NOW() WHERE extension = ? ;`;
            db.query(updateLiveAgentOuLog, [agent_id], (err, result) => {
                if (err) {
                    console.error('Error updating live_Agent_Log:', err);
                    return res.status(500).json({ message: 'Failed to update live_Agent_Log', error: err.message });
                }
                console.log('live_Agent_Logs updated successfully');
                res.status(200).json({ message: 'All items inserted successfully' });
                console.log({ message: 'All items inserted successfully' });
            });
        });


    } catch (err) {
        console.log(err);
        res.status(500).json({ message: 'Failed to insert items', error: err.message });
    }
});

module.exports = router;