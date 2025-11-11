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
router.post('/logout', async (req, res) => {

    const logOutExtension = req.body.logOutExtension;
    console.log('supervisor_id is: ', logOutExtension);
    const updateLiveAgentLog = `UPDATE asterisk_cdr_rports.live_Supervisor_Log_Record SET status = '0', created_at = NOW() WHERE extension = ? ;`;
    db.query(updateLiveAgentLog, [logOutExtension], (err, result) => {
        if (err) {
            console.error('Error updating live_Supervisor_Log_Record:', err);
            return res.status(500).json({ message: 'Failed to update Live Supervisor Log', error: err.message });
        }
        console.log('Live Supervisor Log updated successfully');
        res.status(200).json({ message: 'All items inserted successfully' });
        console.log({ message: 'All items inserted successfully' });
    });

});

module.exports = router;