const express = require('express');
const router = express.Router();
const mysql = require('mysql');
const { formatDate } = require('../../format-date');
require('dotenv').config();

// Create a MySQL connection pool
const db = require('../../db');


// get extensions data
router.get('/getInboundCallList/:extensionNumber', (req, res) => {
    const extensionNumber = req.params.extensionNumber;
    const getInboundCallList = `
     SELECT DATE_FORMAT(time, '%Y-%m-%d %H:%i:%s') AS calldate, C.src, C.uniqueid AS unique_id, Q.queuename AS queue_name, Q.event AS event_type, Q.data2 AS talk_time FROM asterisk.queue_log Q
LEFT JOIN asterisk.cdr C ON C.uniqueid = Q.callid 
WHERE (Q.event = 'COMPLETECALLER' OR Q.event = 'COMPLETEAGENT')
AND Q.agent = ?
order by time desc;
    `

    // Execute the SQL query
    db.query(getInboundCallList, [extensionNumber], (err, result) => {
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