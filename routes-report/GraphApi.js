const express = require('express');
const router = express.Router();
const { formatDate } = require('../Utills/Utills'); // Importing formatDate function
const db = require('../db');

router.get('/', (req, res) => {
    const startDate = new Date();
    startDate.setDate(startDate.getDate() - 10);
    const formattedStartDate = formatDate(startDate);
    const formattedEndDate = formatDate(new Date());

    const sqlGet = `
    SELECT 
    '0-15' AS period,
    (SUM(CASE WHEN hold_time <= 15 THEN 1 ELSE 0 END) / COUNT(*)) * 100 AS percentage
FROM 
    (SELECT 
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
    JOIN 
        asterisk_cdr_rports.users u ON SUBSTRING_INDEX(SUBSTRING_INDEX(q.queue_member_channel, '/', -1), '-', 1) = u.extension 
    WHERE 
        q.event_type IN ('COMPLETEAGENT', 'COMPLETECALLER')) AS subquery
UNION
SELECT 
    '15-30' AS period,
    (SUM(CASE WHEN hold_time > 15 AND hold_time <= 30 THEN 1 ELSE 0 END) / COUNT(*)) * 100 AS percentage
FROM 
    (SELECT 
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
    JOIN 
        asterisk_cdr_rports.users u ON SUBSTRING_INDEX(SUBSTRING_INDEX(q.queue_member_channel, '/', -1), '-', 1) = u.extension 
    WHERE 
        q.event_type IN ('COMPLETEAGENT', 'COMPLETECALLER')) AS subquery
UNION
SELECT 
    '30-45' AS period,
    (SUM(CASE WHEN hold_time > 30 AND hold_time <= 45 THEN 1 ELSE 0 END) / COUNT(*)) * 100 AS percentage
FROM 
    (SELECT 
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
    JOIN 
        asterisk_cdr_rports.users u ON SUBSTRING_INDEX(SUBSTRING_INDEX(q.queue_member_channel, '/', -1), '-', 1) = u.extension 
    WHERE 
        q.event_type IN ('COMPLETEAGENT', 'COMPLETECALLER')) AS subquery
UNION
SELECT 
    '45-60' AS period,
    (SUM(CASE WHEN hold_time > 45 AND hold_time <= 60 THEN 1 ELSE 0 END) / COUNT(*)) * 100 AS percentage
FROM 
    (SELECT 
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
    JOIN 
        asterisk_cdr_rports.users u ON SUBSTRING_INDEX(SUBSTRING_INDEX(q.queue_member_channel, '/', -1), '-', 1) = u.extension 
    WHERE 
        q.event_type IN ('COMPLETEAGENT', 'COMPLETECALLER')) AS subquery;

    `;


    db.query(sqlGet, (err, result) => {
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
