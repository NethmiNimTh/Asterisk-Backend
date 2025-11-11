const express = require('express');
const router = express.Router();
const mysql = require('mysql');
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
router.post('/loginTime', async (req, res) => {
    const { extension, uniqueId } = req.body;
    console.log('contact data', extension, ' ', uniqueId);

    const postLogoutReasons = `INSERT INTO asterisk_agent.login_status (user) VALUES (?);`;
    const sqlInsertAgentStatus = `INSERT INTO asterisk_agent.agent_status (user, reason, status, uniqueId) VALUES (?,?,?,?);`;

    try {
        // Use queryAsync to handle the query and capture results
        const result1 = await queryAsync(postLogoutReasons, [extension]);
        const result2 = await queryAsync(sqlInsertAgentStatus, [extension, 'logToApp', 'notReady', uniqueId]);

        // Send the results directly in the JSON response
        res.status(200).json({ message: 'All items inserted successfully', result1, result2 });
        console.log('loging time ', result1, ' ', result2);
    } catch (err) {
        console.log(err);
        res.status(500).json({ message: 'Failed to insert items', error: err.message });
    }
});

module.exports = router;
