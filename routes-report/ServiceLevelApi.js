const express = require('express');
const router = express.Router();
const { formatDate } = require('../Utills/Utills'); // Importing formatDate function
const mysql = require('mysql');
require('dotenv').config();

// Create a MySQL connection pool
const db = require('../db');

router.get('/', (req, res) => {
    // Call the stored procedure
    const sqlCall = `CALL spGetServiceLevel()`;

    db.query(sqlCall, (err, result) => {
        if (err) {
            console.error('Error fetching data:', err);
            res.status(500).json({ error: 'Error fetching data' });
        } else {
            // Since result[0] will contain the rows returned by the stored procedure
            const data = result[0];
            res.status(200).json(data);
        }
    });
});

module.exports = router;
