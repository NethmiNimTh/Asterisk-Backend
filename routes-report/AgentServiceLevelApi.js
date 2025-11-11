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
        SELECT
     time,agent,
    calls_15_or_less,calls_between_15_and_30,calls_between_30_and_45,calls_between_45_and_60
FROM (
    SELECT
        subquery.username,
        subquery.time,
        subquery.agent,
        subquery.extension,
        SUM(CASE WHEN subquery.hold_seconds <= 15 THEN 1 ELSE 0 END) AS calls_15_or_less,
        SUM(CASE WHEN subquery.hold_seconds > 15 AND subquery.hold_seconds <= 30 THEN 1 ELSE 0 END) AS calls_between_15_and_30,
        SUM(CASE WHEN subquery.hold_seconds > 30 AND subquery.hold_seconds <= 45 THEN 1 ELSE 0 END) AS calls_between_30_and_45,
        SUM(CASE WHEN subquery.hold_seconds > 45 AND subquery.hold_seconds <= 60 THEN 1 ELSE 0 END) AS calls_between_45_and_60
    FROM (
        SELECT 
            u.username,
            u.firstName,
            CONCAT_WS(' ', u.firstName, u.lastName) AS agent,
            u.lastName,
			u.extension,
            t1.callid,
            t1.time,
            TIMESTAMPDIFF(SECOND, t1.time, t2.time) AS hold_seconds,
            TIMESTAMPDIFF(SECOND, t2.time, t3.time) AS talk_seconds
        FROM asterisk.queue_log t1
        JOIN asterisk.queue_log t2 
            ON t1.callid = t2.callid 
           AND t1.event = 'ENTERQUEUE'
           AND t2.event = 'CONNECT'
        JOIN asterisk.queue_log t3 
            ON t1.callid = t3.callid
           AND (t3.event = 'COMPLETEAGENT' OR t3.event = 'COMPLETECALLER')
        JOIN asterisk_cdr_rports.users u
            ON u.extension = t3.agent
    ) AS subquery
    GROUP BY subquery.username
) AS hold_time_counts
 ;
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
