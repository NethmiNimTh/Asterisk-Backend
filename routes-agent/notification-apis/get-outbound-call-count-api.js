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
router.get('/getOutBoundCount/:extensionNumber', (req, res) => {
    const extensionNumber = req.params.extensionNumber;
    const getOutBoundCount = `SELECT COUNT(DISTINCT uniqueid) AS outboundCount
        FROM asterisk_cdr_rports.cdr
        WHERE calldate >= CURDATE()
        AND calldate < CURDATE() + INTERVAL 1 DAY
        AND lastapp = 'Dial'
        AND channel like ?;`
   
    // Execute the SQL query
    db.query(getOutBoundCount, [`%${extensionNumber}%`], (err, result) => {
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