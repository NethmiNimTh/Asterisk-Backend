const express = require('express');
const router = express.Router();
const mysql = require('mysql');
const { formatDate } = require('../../format-date');
require('dotenv').config();

// Create a MySQL connection pool
const db = require('../../db');


// get extensions data
router.get('/getOutboundCallList/:extensionNumber', (req, res) => {
    const extensionNumber = req.params.extensionNumber;
    const getOutboundCallList = `
     SELECT uniqueid, dst, DATE_FORMAT(calldate, '%Y-%m-%d %H:%i:%s') AS calldate, billsec, disposition FROM asterisk.cdr
WHERE lastapp = 'Dial' AND channel LIKE ?
ORDER BY calldate DESC;
    `

    // Execute the SQL query
    db.query(getOutboundCallList, [`%${extensionNumber}%`], (err, result) => {
        if (err) {
            // console.error(err);
            res.status(500).send('Internal Server Error');
            return;
        }
        // console.log(result);
        res.status(200).json(result);
    });
});


module.exports = router;