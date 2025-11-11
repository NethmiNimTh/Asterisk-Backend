const express = require('express');
const router = express.Router();
const mysql = require('mysql');
const { formatDate } = require('../../format-date');
require('dotenv').config();

// Create a MySQL connection pool
const db = require('../../db');


// get extensions data
router.get('/extensions', (req, res) => {
    const sqlGetExtensions = `SELECT * FROM users WHERE role = 'agent';`

    // Execute the SQL query
    db.query(sqlGetExtensions, (err, result) => {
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