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

    const sql = `
        SELECT C.calldate, C.src, C.dcontext, CONCAT_WS(' ', U.firstName, U.lastName) AS agentFullName, 
               C.duration, C.disposition, C.uniqueid AS destination_number, C.dst AS userfiled 
        FROM asterisk.cdr C 
        LEFT JOIN asterisk_cdr_rports.users U 
        ON SUBSTRING_INDEX(SUBSTRING_INDEX(C.dstchannel, '-', 1), '/', -1) = U.extension
        WHERE channel LIKE '%gw-oneaccess%' 
          AND (C.calldate BETWEEN ? AND ?)
        ORDER BY calldate DESC;
    `;

    db.query(sql, [formattedStartDate, formattedEndDate], (err, result) => {
        if (err) {
            console.error('Error fetching data:', err);
            return res.status(500).json({ error: 'Error fetching data' });
        }

        const data = result.map(entry => ({
            ...entry,
            calldate: formatDate(entry.calldate) // formatting for frontend
        }));

        res.status(200).json(data);
    });
});


module.exports = router;
