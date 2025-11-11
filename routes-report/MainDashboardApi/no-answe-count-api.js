const express = require('express');
const router = express.Router();
const mysql = require('mysql');
const { formatDate } = require('../../format-date');
require('dotenv').config();

// Create a MySQL connection pool
const db = require('../../db');

router.get('/getNoAnswerCount', (req, res) => {
    // Construct SQL query to get the count of "NO ANSWER" calls for today
    const sqlNoAnswerCallGet = `
        SELECT COUNT(DISTINCT uniqueid) AS call_count
        FROM cdr
        WHERE DATE(calldate) = CURDATE() AND disposition='NO ANSWER';
    `;

    // Execute the SQL query
    db.query(sqlNoAnswerCallGet, (err, result) => {
        if (err) {
            console.error(err);
            res.status(500).send('Internal Server Error');
            return;
        }

        // Extract the call count from the result
        const callCount = result[0].call_count || 0;

        // Send the call count as the response
        res.send({ call_count: callCount });
        // console.log('Today\'s NO ANSWER call count:', callCount);
    });
});

module.exports = router;