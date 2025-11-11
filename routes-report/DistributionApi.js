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
        SELECT C.calldate, Q.queuename, CONCAT_WS(' ', U.firstName, U.lastName)  AS agent, C.src, MAX(Q.data1), MAX(Q.data2), C.dst  FROM asterisk.queue_log Q
LEFT JOIN asterisk.cdr C ON C.uniqueid = Q.callid
LEFT JOIN asterisk_cdr_rports.users U ON  SUBSTRING_INDEX(SUBSTRING_INDEX(C.dstchannel, '-', 1), '/', -1) = U.extension
WHERE C.lastapp NOT IN ('Dial') AND (Q.event = 'COMPLETEAGENT' OR Q.event = 'COMPLETECALLER') AND calldate BETWEEN  ? AND ?
group by C.uniqueid
order by C.calldate desc; 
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
