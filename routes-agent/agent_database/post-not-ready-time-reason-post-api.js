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
router.post('/postNotReadyReasons', async (req, res) => {

    const { agent_id, logout_reason, uniqueId } = req.body;

    let dbId = req.body.agentStatusId;

    console.log(' ready data ', agent_id, ' ', logout_reason, ' ', dbId);
    const sqlInsertAgentStatus = "INSERT INTO asterisk_agent.agent_status (user, reason, status, uniqueId) VALUES (?,?,?,?); ";
    const getLogingTime = `select readyTime from asterisk_agent.agent_status where uniqueId= ? ;`;
    const getReadyTime = `select notReadyTime from asterisk_agent.agent_status where uniqueId = ?;`;
    const sqlUpdateAgentStatus = `UPDATE asterisk_agent.agent_status set idle_time=? where uniqueId = ?; `;

    try {
        const result1 = await queryAsync(sqlInsertAgentStatus, [agent_id, logout_reason, 'notReady', uniqueId]);
        // dbId += 1;
        console.log(dbId);
        const result2 = await queryAsync(getLogingTime, [uniqueId]);
        dbId += 1;
        console.log(dbId);
        const result3 = await queryAsync(getReadyTime, [uniqueId]);
        dbId -= 1;
        console.log(dbId);
        // Calculate the time difference in seconds
        const loginTime = new Date(result2[0].readyTime);
        const readyTime = new Date(result3[0].notReadyTime);
        const timeDiffInSeconds = Math.floor((readyTime - loginTime) / 1000);

        console.log('Time difference in seconds:', timeDiffInSeconds);

        
        const result4 = await queryAsync(sqlUpdateAgentStatus, [timeDiffInSeconds,dbId]);
       
        res.status(200).json({ message: 'All items inserted successfully' });
        console.log('result2 ', result2, ' ', result3,' ', timeDiffInSeconds);
    } catch (err) {
        console.log(err);
        res.status(500).json({ message: 'Failed to insert items', error: err.message });
    }
});


module.exports = router;