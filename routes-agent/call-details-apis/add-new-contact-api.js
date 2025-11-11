const express = require('express');
const router = express.Router();
const mysql = require('mysql');
const { formatDate } = require('../../format-date');

require('dotenv').config();


// Create a MySQL connection pool
const db = require('../../db');
const multer = require('multer');

// Multer setup to handle form-data
const upload = multer();

// get extensions data
router.post('/addContactData', upload.none(), (req, res) => {
    
    const { name, mobile, extensionNumber} = req.body;

    console.log(' contac data ', name, ' ', mobile);
    const addContactData = `
     INSERT INTO asterisk_cdr_rports.contacts (mobile_no, name, tenant_id, extension) VALUES (?,?,?,?);
    `

    // Execute the SQL query
    db.query(addContactData, [mobile, name, '1', extensionNumber], (err, result) => {
        if (err) {
            console.error(err);
            res.status(500).send('Internal Server Error');
            return;
        }
        console.log(result);
        res.status(200).json(result);
    });
});


module.exports = router;