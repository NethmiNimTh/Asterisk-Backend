const express = require('express');
const router = express.Router();
const mysql = require('mysql');
const { formatDate } = require('../../format-date');
require('dotenv').config();

// Create a MySQL connection pool
const db = require('../../db');

router.get('/getMainOutBoundChart/:extensionNumber', (req, res) => {
    const extensionNumber = req.params.extensionNumber;
    const getMainOutBoundChart = `
        SELECT DATE(calldate) AS call_date, COUNT(DISTINCT uniqueid) AS call_count 
        FROM asterisk.cdr 
        WHERE calldate >= DATE_SUB(CURDATE(), INTERVAL 6 DAY) 
        AND calldate < DATE_ADD(CURDATE(), INTERVAL 1 DAY) 
        AND disposition = 'ANSWERED'
        AND dstchannel LIKE '%my_sip_trunk%'
        AND lastapp = 'Dial'
        AND clid like ? 
        GROUP BY DATE(calldate);
       `;

    db.query(getMainOutBoundChart, [`%${extensionNumber}%`], (err, result) => {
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