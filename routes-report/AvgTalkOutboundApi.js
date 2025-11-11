const express = require('express');
const router = express.Router();
const mysql = require('mysql');
require('dotenv').config();

// Create a MySQL connection pool
const db = require('../db');

// Route to call the stored procedure
router.get('/', (req, res) => {
    const query = 'CALL spGetAvgTalkOutbound()';

    db.query(query, (err, results) => {
        if (err) {
            console.error('Error executing SQL query:', err);
            res.status(500).json({ error: 'Error executing SQL query' });
        } else {
            // Results is an array of arrays. The first element contains the result set.
            const resultSet = results[0];
            // Assuming the result set contains a single row with the average billsec value
            if (resultSet.length > 0) {
                const averageTalkTime = resultSet[0].avg_billsec;
                res.status(200).json({ averageTalkTime });
            } else {
                res.status(404).json({ message: 'No data found' });
            }
        }
    });
});

module.exports = router;
