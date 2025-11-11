const express = require('express');
const router = express.Router();
const mysql = require('mysql');
const { formatDate } = require('../../format-date');
require('dotenv').config();

// Create a MySQL connection pool
const db = require('../../db');

router.get('/getMainMissedCallChart/:extensionNumber', (req, res) => {
    const extensionNumber = req.params.extensionNumber;
    const getMainMissedCallChart = `
        SELECT DATE(cdr.calldate) AS call_date, COUNT(DISTINCT cdr.uniqueid) AS call_count
        FROM asterisk_cdr_rports.cdr cdr
        WHERE cdr.uniqueid NOT IN (
         SELECT sub_cdr.uniqueid
            FROM asterisk_cdr_rports.cdr sub_cdr
            WHERE sub_cdr.disposition = 'ANSWER'
            AND sub_cdr.calldate >= DATE_SUB(CURDATE(), INTERVAL 6 DAY)
            AND sub_cdr.calldate < DATE_ADD(CURDATE(), INTERVAL 1 DAY)
        )
        AND cdr.disposition = 'NO ANSWER'
        AND cdr.calldate >= DATE_SUB(CURDATE(), INTERVAL 6 DAY)
        AND cdr.calldate < DATE_ADD(CURDATE(), INTERVAL 1 DAY)
        AND cdr.dstchannel LIKE ?
        GROUP BY DATE(cdr.calldate)
        ORDER BY call_date;
       `;

    db.query(getMainMissedCallChart, [`%${extensionNumber}%`], (err, result) => {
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