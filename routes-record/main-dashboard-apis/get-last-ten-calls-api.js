const express = require('express');
const router = express.Router();
const mysql = require('mysql');
const { formatDate } = require('../../format-date');
require('dotenv').config();

// Create a MySQL connection pool
const db = require('../../db');

// get abondend call chart data 
router.get('/getLastTenCalls', (req, res) => {
    const sqlGetLastTenCalls = `
      SELECT 
    uniqueid,
    MAX(calldate) AS calldate,
    SUBSTRING_INDEX(GROUP_CONCAT(src ORDER BY calldate DESC), ',', 1) AS ANI,
    SUBSTRING_INDEX(GROUP_CONCAT(dst ORDER BY calldate DESC), ',', 1) AS DNIS,
    SUBSTRING_INDEX(GROUP_CONCAT(duration ORDER BY calldate DESC), ',', 1) AS duration
FROM asterisk.cdr
GROUP BY uniqueid
ORDER BY calldate DESC
LIMIT 10;
    `;

    db.query(sqlGetLastTenCalls, (err, result) => {
        if (err) {
            console.error(err);
            res.status(500).send('Internal Server Error');
            return;
        }

        // Modify each result object to remove the time part from the call_date field
        result.forEach(row => {
            // Format the call_date to match 'YYYY-MM-DD'
            row.call_date = formatDate(row.call_date);
        });

        res.send(result);
        //console.log(result);
    });
});

module.exports = router;