// const express = require('express');
// const router = express.Router();
// const mysql = require('mysql');
// const { formatDate } = require('../../format-date');
// const multer = require('multer');
// const path = require('path');
// require('dotenv').config();

// // Create a MySQL connection pool
// const db = require('../../db');

// const storage = multer.diskStorage({
//     destination: (req, file, cb) => {
//         cb(null, 'D:/DMS/Daily task/AstroPrompt/FullProject/server/profileImages');
//     },
//     filename: (req, file, cb) => {
//         // Generate a unique filename using the current timestamp and the original file extension
//         const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
//         cb(null, file.fieldname + '-' + uniqueSuffix + path.extname(file.originalname));
//     }
// });

// const upload = multer({ storage: storage });

// // get extensions data
// router.post('/addExtensions', upload.single('profilePicture'), (req, res) => {
//     const profilePicture = req.file.filename; // Get the filename of the uploaded image
//     const firstName = req.body.firstName;
//     const lastName = req.body.lastName;
//     const mobile = req.body.mobile;
//     const email = req.body.email;
//     const username = req.body.username;
//     const host = req.body.host;
//     const extensionNumber = req.body.extensionNumber;
//     const password = req.body.password;

//     const sqlInsertExtension = "INSERT INTO users (firstName, lastName, extension, username, password, mobileNumber, email, role, host, profile_picture) VALUES (?,?,?,?,?,?,?,?,?,?);";
//     db.query(sqlInsertExtension, [firstName, lastName, extensionNumber, username, password, mobile, email, 'agent', host, profilePicture], (err, result) => {
//         if (err) {
//             console.log(err);
//             res.status(500).json({ message: 'Failed to insert item' });
//         } else {
//             // console.log(result);
//             res.status(200).json({ message: 'Item Insert successfully' });
//         }
//     });
// });

// module.exports = router;

const express = require('express');
const router = express.Router();
const bcrypt = require('bcrypt'); // Add bcrypt for hashing
const multer = require('multer');
const path = require('path');
require('dotenv').config();

// Create a MySQL connection pool
const db = require('../../db');

const storage = multer.diskStorage({
    destination: (req, file, cb) => {
        cb(null, 'D:/DMS/Daily task/AstroPrompt/FullProject/server/profileImages');
    },
    filename: (req, file, cb) => {
        // Generate a unique filename using the current timestamp and the original file extension
        const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
        cb(null, file.fieldname + '-' + uniqueSuffix + path.extname(file.originalname));
    }
});

const upload = multer({ storage: storage });

// get extensions data
router.post('/addExtensions', upload.single('profilePicture'), async (req, res) => {
    try {
        const profilePicture = req.file.filename; // Get the filename of the uploaded image
        const firstName = req.body.firstName;
        const lastName = req.body.lastName;
        const mobile = req.body.mobile;
        const email = req.body.email;
        const username = req.body.username;
        const host = req.body.host;
        const extensionNumber = req.body.extensionNumber;
        const password = req.body.password;

        // Hash the password before inserting it into the database
        const saltRounds = 10;
        const hashedPassword = await bcrypt.hash(password, saltRounds);

        const sqlInsertExtension = `
            INSERT INTO users (firstName, lastName, extension, username, password, mobileNumber, email, role, host, profile_picture)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?);
        `;
        db.query(sqlInsertExtension, [firstName, lastName, extensionNumber, username, hashedPassword, mobile, email, 'agent', host, profilePicture], (err, result) => {
            if (err) {
                console.log(err);
                return res.status(500).json({ message: 'Failed to insert item' });
            } else {
                return res.status(200).json({ message: 'Item inserted successfully' });
            }
        });
    } catch (error) {
        console.error('Error inserting item:', error);
        return res.status(500).json({ message: 'Internal Server Error' });
    }
});

module.exports = router;
