const express = require('express');
const router = express.Router();
const mysql = require('mysql');
const { formatDate } = require('../../format-date');
const multer = require('multer');
const path = require('path');
require('dotenv').config();

// Create a MySQL connection pool
const db = require('../../db');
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

// get admin/manager data
router.get('/getVoicemailDataCount', (req, res) => {
    const getVoicemailDataCount = `SELECT COUNT(*) AS count_data FROM (SELECT *, CASE WHEN cdr.dst = '2' THEN 'voice mail' ELSE cdr.dst END AS destination_alias FROM asterisk_cdr_rports.cdr cdr WHERE cdr.dcontext = 'VoiceMail_CallBack' AND cdr.dst = '2' GROUP BY cdr.uniqueid ) AS subquery;`

    // Execute the SQL query
    db.query(getVoicemailDataCount, (err, result) => {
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