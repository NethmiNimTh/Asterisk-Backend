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

router.post('/addNewNightMode', upload.single('profilePicture'), (req, res) => {
    const fromValue = req.body.fromValue;
    const toValue = req.body.toValue;
    // const mobile = req.body.mobile;
    // const email = req.body.email;
    const username = req.body.username;
    // const role = req.body.role;
    // const extensionNumber = req.body.extensionNumber;
    // const password = req.body.password;

    // console.log('fromValue is: ', username);

    const sqlInsertExtension = "INSERT INTO nightMode (statuss, from_time, to_time, username) VALUES (?,?,?,?);";
    db.query(sqlInsertExtension, ['YES', fromValue, toValue, username], (err, result) => {
        if (err) {
            // console.log(err);
            res.status(500).json({ message: 'Failed to insert item' });
        } else {
            // console.log(result);
            res.status(200).json({ message: 'Item Insert successfully' });
        }
    });
});


module.exports = router;