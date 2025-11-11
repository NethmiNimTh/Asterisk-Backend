const express = require('express');
const router = express.Router();
const { formatDate } = require('../Utills/Utills'); // Importing formatDate function
const mysql = require('mysql');
require('dotenv').config();

// Create a MySQL connection pool
const db = require('../db');

router.get('/', (req, res) => {
    const { startDate, endDate } = req.query;
    const formattedStartDate = formatDate(startDate);
    const formattedEndDate = formatDate(endDate);

    // Call the stored procedure
    const sqlCall = `CALL spGetVoicemail(?, ?)`;

    db.query(sqlCall, [formattedStartDate, formattedEndDate], (err, result) => {
        if (err) {
            console.error('Error fetching data:', err);
            res.status(500).json({ error: 'Error fetching data' });
        } else {
            // Since result[0] will contain the rows returned by the stored procedure
            const data = result[0];
            data.forEach(entry => {
                entry.calldate = formatDate(entry.calldate);
            });
            res.status(200).json(data);
        }
    });
});

module.exports = router;
