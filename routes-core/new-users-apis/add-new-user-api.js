const express = require('express');
const router = express.Router();
const mysql = require('mysql');
const { formatDate } = require('../../format-date');
const multer = require('multer');
const path = require('path');
require('dotenv').config();
const { encrypt } = require('./../login-apis/veryfy-token');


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

router.post('/addRegister', upload.single('profilePicture'), (req, res) => {
    const profilePicture = req.file.filename; // Get the filename of the uploaded image
    const firstName = req.body.firstName;
    const lastName = req.body.lastName;
    const mobile = req.body.mobile;
    const email = req.body.email;
    const username = req.body.username;
    // const role = req.body.role;
    const extensionNumber = req.body.extensionNumber;
    const rawPassword = req.body.password;
    const password = encrypt(rawPassword);
    const selectedItems = req.body.selectedItems;

    // console.log('role is: ', role);

    const sqlInsertExtension = "INSERT INTO users (firstName, lastName, extension, username, password, mobileNumber, email, role, profile_picture) VALUES (?,?,?,?,?,?,?,?,?);";
    db.query(sqlInsertExtension, [firstName, lastName, extensionNumber, username, password, mobile, email, 'admin', profilePicture], (err, result) => {
        if (err) {
            console.log(err);
            res.status(500).json({ message: 'Failed to insert item' });
        }
        console.log(result);
        const createAuthenticAppTable = `CREATE TABLE IF NOT EXISTS asterisk_cdr_rports.admin_Application_Access (
            id INT(11) NOT NULL AUTO_INCREMENT,
            extension INT(11) NOT NULL,
            Core VARCHAR(100),
            Record VARCHAR(100),
            Report VARCHAR(100),
            Create_by VARCHAR(100),
            Create_at DATETIME DEFAULT CURRENT_TIMESTAMP,            
            PRIMARY KEY (id));`;

        db.query(createAuthenticAppTable, (err) => {
            if (err) {
                console.error('Error creating admin_Application_Access table:', err);
                res.status(500).json({ message: 'Internal Server Error' });
                return;
            }
            console.log('admin_Application_Access table ensured');
        });

        const sqlInsertAppAccess = "INSERT INTO asterisk_cdr_rports.admin_Application_Access (extension, Core, Record, Report, Create_by) VALUES (?,?,?,?,?);";
        db.query(sqlInsertAppAccess, [extensionNumber, selectedItems.includes('Core') ? '1' : '0', selectedItems.includes('Record') ? '1' : '0', selectedItems.includes('Report') ? '1' : '0', 'admin'], (err, result) => {
            if (err) {
                console.log(err);
                res.status(500).json({ message: 'Failed to insert item' });
                return;
            }
            console.log(result);
            res.status(200).json({ message: 'Item Insert successfully' });
        });


    });
});


module.exports = router;