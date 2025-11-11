const express = require('express');
const router = express.Router();
const mysql = require('mysql');
const { formatDate } = require('../../format-date');
require('dotenv').config();

// Create a MySQL connection pool
const db = require('../../db');

// get Service level for each agents data
router.get('/getServiceLevel', (req, res) => {
    const sqlGetServiceLevel = `SELECT
    username,
    ((calls_15_or_less*4)+(calls_between_15_and_30*3)+(calls_between_30_and_45*2)+(calls_between_45_and_60*1))*100 /
    ((calls_15_or_less+calls_between_15_and_30+calls_between_30_and_45+calls_between_45_and_60)*5) AS service_level,
    (calls_15_or_less+calls_between_15_and_30+calls_between_30_and_45+calls_between_45_and_60) AS call_count
FROM (
    SELECT
        subquery.username,
        SUM(CASE WHEN subquery.hold_time <= 15 THEN 1 ELSE 0 END) AS calls_15_or_less,
        SUM(CASE WHEN subquery.hold_time > 15 AND subquery.hold_time <= 30 THEN 1 ELSE 0 END) AS calls_between_15_and_30,
        SUM(CASE WHEN subquery.hold_time > 30 AND subquery.hold_time <= 45 THEN 1 ELSE 0 END) AS calls_between_30_and_45,
        SUM(CASE WHEN subquery.hold_time > 45 AND subquery.hold_time <= 60 THEN 1 ELSE 0 END) AS calls_between_45_and_60
    FROM (
        SELECT
            q.id,
            q.timestamp,
            q.unique_id,
            q.queue_name,
            q.queue_member_channel,
            q.event_type,
            SUBSTRING_INDEX(SUBSTRING_INDEX(q.event_parameters, '|', 1), '|', -1) AS hold_time,
            SUBSTRING_INDEX(SUBSTRING_INDEX(q.event_parameters, '|', 2), '|', -1) AS talk_time,
            u.username
        FROM
            asterisk_cdr_rports.test_queue_log q
        JOIN asterisk_cdr_rports.users u ON SUBSTRING_INDEX(SUBSTRING_INDEX(q.queue_member_channel, '/', -1), '-', 1) = u.extension
        WHERE (q.event_type = 'COMPLETEAGENT' OR q.event_type = 'COMPLETECALLER')
    ) AS subquery
    GROUP BY subquery.username
) AS hold_time_counts;`

    // Execute the SQL query
    db.query(sqlGetServiceLevel, (err, result) => {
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