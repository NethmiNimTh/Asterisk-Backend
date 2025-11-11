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
router.get('/getIncomeCallCount/:extensionNumber', (req, res) => {
    const extensionNumber = req.params.extensionNumber;
    const startDate = getStartDate(); // Get the start date for the past 7 days
    const currentDate = new Date(startDate); // Start iterating from the start date
    
    // Adjust the date by incrementing as needed
    const formattedDate = formatDate(currentDate); // Format the current date

    const getIncomeCallCount = `select COUNT(DISTINCT uniqueid) AS inboundCount 
        from asterisk_cdr_rports.cdr 
        where dstchannel like ? 
        AND calldate >= CURDATE() 
        AND calldate < CURDATE() + INTERVAL 1 DAY 
        AND disposition = 'ANSWERED';`

    // Execute the SQL query
    db.query(getIncomeCallCount, [`%${extensionNumber}%`],  (err, result) => {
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
