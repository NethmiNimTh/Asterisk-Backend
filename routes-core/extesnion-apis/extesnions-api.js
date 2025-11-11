const express = require('express');
const router = express.Router();
const mysql = require('mysql');
const { formatDate } = require('../../format-date');
require('dotenv').config();

// Create a MySQL connection pool
const db = require('../../db');


// get extensions data
router.get('/extensions', (req, res) => {
    const sqlGetExtensions = `SELECT U.id, U.firstName, U.username, U.lastName, U.extension, U.mobileNumber, U.email, U.profile_picture, A.inbound, A.outbound FROM asterisk_cdr_rports.users U 
                                LEFT JOIN asterisk_cdr_rports.agent_Application_Access A ON U.extension = A.extension
                                WHERE (U.role = 'agent');`

    // Execute the SQL query
    db.query(sqlGetExtensions, (err, result) => {
        if (err) {
            console.error(err);
            res.status(500).send('Internal Server Error');
            return;
        }
        // console.log('extension datra ',result);
        res.status(200).json(result);
    });
});


module.exports = router;