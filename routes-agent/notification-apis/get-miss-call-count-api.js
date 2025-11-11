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

// Function to get the start date of the past 7 days
function getStartDate() {
    const today = new Date();
    const startDate = new Date(today);
    startDate.setDate(today.getDate() - 6); // Subtract 6 days from today
    return startDate;
}


// get admin/manager data
router.get('/getMissCallCount/:extensionNumber', (req, res) => {

    const extensionNumber = req.params.extensionNumber;
    const getMissCallCount = `
        SELECT ? AS dst, COUNT(DISTINCT cdr.uniqueid) AS missCallCount
        FROM asterisk_cdr_rports.cdr cdr
        WHERE cdr.uniqueid NOT IN (
            SELECT sub_cdr.uniqueid
            FROM asterisk_cdr_rports.cdr sub_cdr
            WHERE sub_cdr.disposition = 'ANSWER'
            AND sub_cdr.calldate >= CURDATE()
            AND sub_cdr.calldate < CURDATE() + INTERVAL 1 DAY
        )
        AND cdr.disposition = 'NO ANSWER'
        AND cdr.calldate >= CURDATE()
        AND cdr.calldate < CURDATE() + INTERVAL 1 DAY
        AND cdr.dstchannel LIKE ?;
    `;

    // Execute the SQL query
    db.query(getMissCallCount, [extensionNumber, `%${extensionNumber}%`], (err, result) => {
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