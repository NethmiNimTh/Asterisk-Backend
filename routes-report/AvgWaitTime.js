const express = require('express');
const router = express.Router();
const mysql = require('mysql');
require('dotenv').config();

// Create a MySQL connection pool
const db = require('../db');

router.get('/', (req, res) => {
    const query = `
    SELECT 
    (avarage_hold_time*100/max_hold_time) AS hold_time_pre
FROM (
    SELECT
        MAX(CAST(SUBSTRING_INDEX(SUBSTRING_INDEX(event_parameters, '|', 1), '|', -1) AS UNSIGNED)) AS max_hold_time,
        MAX(CAST(SUBSTRING_INDEX(SUBSTRING_INDEX(event_parameters, '|', 2), '|', -1) AS UNSIGNED)) AS max_talk_time,
        (SUM(SUBSTRING_INDEX(SUBSTRING_INDEX(event_parameters, '|', 1), '|', -1))/COUNT(*)) AS avarage_hold_time,
        (SUM(SUBSTRING_INDEX(SUBSTRING_INDEX(event_parameters, '|', 2), '|', -1))/ COUNT(*)) AS avarage_talk_time
    FROM
        asterisk_cdr_rports.test_queue_log q
    JOIN asterisk_cdr_rports.users u ON SUBSTRING_INDEX(SUBSTRING_INDEX(q.queue_member_channel, '/', -1), '-', 1) = u.extension
    WHERE (q.event_type = 'COMPLETEAGENT') OR (q.event_type = 'COMPLETECALLER')
) AS max_times;

    `;

    db.query(query, (err, result) => {
        if (err) {
            console.error('Error executing SQL query:', err);
            res.status(500).json({ error: 'Error executing SQL query' });
        } else {
            // Assuming the result is an array with a single object containing the average talk time
            const averageTalkTime = result[0].talk_time_pre; // Correct key name
            console.log(averageTalkTime);
            res.status(200).json(result); // Correct key name
        }
    });
});

module.exports = router;
