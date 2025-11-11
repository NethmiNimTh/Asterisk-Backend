const express = require('express');
const router = express.Router();
const mysql = require('mysql');
const { formatDate } = require('../../format-date');
require('dotenv').config();

// Create a MySQL connection pool
const db = require('../../db');

// get queue call count chart data 
router.get('/getQueueCallChart', (req, res) => {
    const sqlQueueCallChartGet = `
    SELECT 
    COUNT(DISTINCT uniqueid) AS call_count, 
    SUBSTRING_INDEX(lastdata, ',', 1) AS queue_name
FROM 
    asterisk_cdr_rports.cdr
WHERE 
    lastapp = 'Queue' 
GROUP BY 
    queue_name;
    `;

    db.query(sqlQueueCallChartGet, (err, result) => {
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
        // console.log(result);
    });
});

module.exports = router;