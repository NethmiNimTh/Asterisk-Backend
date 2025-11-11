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
router.get('/getEditSupervisorsData/:extension', (req, res) => {
    // console.log('Get Edit Extension API called');
    const sqlGetEditExtensions = `SELECT U.id, U.firstName, U.lastName, U.extension, U.username, U.mobileNumber, U.email, U.profile_picture, A.Core, A.Record, A.Report  FROM asterisk_cdr_rports.users U 
                                    LEFT JOIN asterisk_cdr_rports.admin_Application_Access A ON U.extension = A.extension
                                    WHERE U.id = ?`
    const extension = req.params.extension;
    // Execute the SQL query
    db.query(sqlGetEditExtensions, extension, (err, result) => {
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