const express = require('express');
const router = express.Router();
const mysql = require('mysql');
const { formatDate } = require('../../format-date');
require('dotenv').config();

// Create a MySQL connection pool
const db = require('../../db');

// get Service level for each agents data
router.get('/getAgentServiceLevel/:extensionNumber', (req, res) => {
    const extensionNumber = req.params.extensionNumber;
    const getAgentServiceLevel = `
    SELECT
    username, extension,
    ((calls_15_or_less*4)+(calls_between_15_and_30*3)+(calls_between_30_and_45*2)+(calls_between_45_and_60*1))*100 /
    ((calls_15_or_less+calls_between_15_and_30+calls_between_30_and_45+calls_between_45_and_60)*5) AS service_level,
    (calls_15_or_less+calls_between_15_and_30+calls_between_30_and_45+calls_between_45_and_60) AS call_count
FROM (
    SELECT
        subquery.username,
        subquery.extension,
        SUM(CASE WHEN subquery.hold_seconds <= 15 THEN 1 ELSE 0 END) AS calls_15_or_less,
        SUM(CASE WHEN subquery.hold_seconds > 15 AND subquery.hold_seconds <= 30 THEN 1 ELSE 0 END) AS calls_between_15_and_30,
        SUM(CASE WHEN subquery.hold_seconds > 30 AND subquery.hold_seconds <= 45 THEN 1 ELSE 0 END) AS calls_between_30_and_45,
        SUM(CASE WHEN subquery.hold_seconds > 45 AND subquery.hold_seconds <= 60 THEN 1 ELSE 0 END) AS calls_between_45_and_60
    FROM (
        SELECT 
            u.username,
			u.extension,
            t1.callid,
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
WHERE extension = ?;
    `

    // Execute the SQL query
    db.query(getAgentServiceLevel, extensionNumber, (err, result) => {
        if (err) {
            console.error(err);
            res.status(500).send('Internal Server Error');
            return;
        }
        // console.log(result);
        res.status(200).json(result);
    });
});

module.exports = router;