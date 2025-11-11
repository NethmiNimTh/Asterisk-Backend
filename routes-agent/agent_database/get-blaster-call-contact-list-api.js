const express = require('express');
const router = express.Router();
const mysql = require('mysql');
const { formatDate } = require('../../format-date');
const multer = require('multer');
const path = require('path');
require('dotenv').config();

// Create a MySQL connection pool
const db = require('../../db');
const { log } = require('console');
const { FILE_PATH } = require('../../config');

const storage = multer.diskStorage({
    destination: (req, file, cb) => {
        cb(null, `${FILE_PATH}`);
    },
    filename: (req, file, cb) => {
        // Generate a unique filename using the current timestamp and the original file extension
        const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
        cb(null, file.fieldname + '-' + uniqueSuffix + path.extname(file.originalname));
    }
});

const upload = multer({ storage: storage });

// get extensions data
router.get('/getBlasterContactList/:extensionNumber', (req, res) => {
    const extensionNumber = req.params.extensionNumber;
    const getBlasterContactList = 'SELECT * FROM asterisk_cdr_rports.blaster_contacts;';

    // Execute the SQL query
    db.query(getBlasterContactList, (err, result) => {
        if (err) {
            console.error(err);
            res.status(500).send('Internal Server Error');
            return;
        }
        console.log(result);
        res.status(200).json(result);
        console.log('list ', result);
    });
});

module.exports = router;