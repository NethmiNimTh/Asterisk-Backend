const express = require('express');
const router = express.Router();
const mysql = require('mysql');
const { formatDate } = require('../../format-date');
require('dotenv').config();

// Create a MySQL connection pool
const db = require('../../db');


// get extensions data
router.get('/getContactList/:extensionNumber', (req, res) => {
    const extensionNumber = req.params.extensionNumber;
    const getContactList = `
     select * from asterisk_cdr_rports.contacts where extension = ?;
    `

    // Execute the SQL query
    db.query(getContactList, [extensionNumber], (err, result) => {
        if (err) {
            // console.error(err);
            res.status(500).send('Internal Server Error');
            return;
        }
        console.log(result);
        res.status(200).json(result);
    });
});


module.exports = router;