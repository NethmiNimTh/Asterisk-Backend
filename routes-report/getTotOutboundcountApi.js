const express = require('express');
const router = express.Router();
const mysql = require('mysql');
require('dotenv').config();

// Create a MySQL connection pool
const db = require('../db');

router.get('/', (req, res) => {
    const query = `
    SELECT count(*) AS Count
    FROM(
        SELECT calldate,src,dst,dcontext,lastapp,duration,disposition,CONCAT(u.firstName, ' ', u.lastName) AS agentFullName
    FROM asterisk_cdr_rports.users u JOIN (SELECT calldate,src,dst,dcontext,lastapp,duration,disposition FROM asterisk_cdr_rports.cdr
    WHERE  lastapp='Dial' AND dstchannel LIKE 'PJSIP/my_sip_trunk%'
    GROUP BY calldate
    ) c ON u.extension=c.src
    ORDER BY calldate DESC) AS subquery;
     `;

    db.query(query, (err, result) => {
        if (err) {
            console.error('Error executing SQL query:', err);
            res.status(500).json({ error: 'Error executing SQL query' });
        } else {
            // Assuming the result is an array with a single object containing the average talk time
            const averageTalkTime = result[0].Count; // Correct key name
            res.status(200).json(result); // Correct key name
        }
    });
});

module.exports = router;
