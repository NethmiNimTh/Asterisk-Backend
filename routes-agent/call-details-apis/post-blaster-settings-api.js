const express = require('express');
const router = express.Router();
const mysql = require('mysql');
const { exec } = require('child_process');
const { formatDate } = require('../../format-date');
require('dotenv').config();


// Create a MySQL connection pool
const db = require('../../db');
const multer = require('multer');
const upload = multer();

// Promisified db.query function to handle asynchronous requests
const queryAsync = (query, params) => {
    return new Promise((resolve, reject) => {
        db.query(query, params, (error, results) => {
            if (error) return reject(error);
            resolve(results);
        });
    });
};

// Get extensions data
router.post('/postBlasterSettings', async (req, res) => {
    const { dnis, concurrentCalls, retries, waitTime, retryTime } = req.body;

    console.log(dnis, concurrentCalls, retries, waitTime, retryTime);

    const callerId = `"My Campaign" <${dnis}>`

    const setBlasterSettings = `UPDATE asterisk.campaign_config SET caller_id = ?, max_retries = ?, retry_time = ?, wait_time = ?, max_concurrent_calls = ?  WHERE id = 1 ;`
    const updateOutgoingDnis = `UPDATE asterisk.ps_endpoints SET from_user = ? WHERE id = 'gw-outgoing';`

    try {
        // Use queryAsync to handle the query and capture results
        const result1 = await queryAsync(setBlasterSettings, [callerId, retries, retryTime, waitTime, concurrentCalls]);
        console.log('result 1 ', result1);

        if (result1.affectedRows > 0) {
            // If the update was successful, update the outgoing DNIS
            const result2 = await queryAsync(updateOutgoingDnis, [dnis]);
            console.log('Outgoing DNIS updated successfully');

            if (result2.affectedRows > 0) {
                // If the insert was successful, execute the shell command
                const command = `asterisk -rx "dialplan reload"`;
                exec(command, (error, stdout, stderr) => {
                    if (error) {
                        console.error(`Error executing command: ${error.message}`);
                        return res.status(500).json({ message: 'Failed to reload dialplan', error: error.message });
                    }
                    console.log(`Command output: ${stdout}`);
                    res.status(200).json({ message: 'Blaster settings updated successfully' });
                });
            } else {
                res.status(400).json({ message: 'Failed to update blaster settings' });
            }

        } else {
            res.status(400).json({ message: 'Failed to update Outgoing DNIS' });
            return;
        }

    } catch (err) {
        console.log(err);
        res.status(500).json({ message: 'Failed to insert items', error: err.message });
    }
});


module.exports = router;
