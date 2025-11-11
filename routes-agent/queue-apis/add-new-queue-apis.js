const express = require('express');
const router = express.Router();
const mysql = require('mysql');
const multer = require('multer');
const path = require('path');
const axios = require('axios');
require('dotenv').config();

// Create a MySQL connection pool
const db = require('../../db');
const { API_KEY, FILE_PATH } = require('../../config');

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

// router.post('/addNewQueue', upload.single('profilePicture'), (req, res) => {
//     const queueName = req.body.queueName;

//     const sqlInsertQueue = "INSERT INTO asterisk.queues (name, context, strategy, timeout, retry, wrapuptime, ringinuse) VALUES (?,?,?,?,?,?,?);";
//     db.query(sqlInsertQueue, [queueName, 'from_external', 'leastrecent', 15, 1, 300, 'no'], async (err, result) => {
//         if (err) {
//             console.log(err);
//             res.status(500).json({ message: 'Failed to insert item' });
//         } else {
//             try {
//                 // Prepare the data to send to the PHP script
//                 const formData = new URLSearchParams();
//                 formData.append('queueName', queueName);

//                 // Send the data to the PHP script
//                 const phpResponse = await axios.post(`${API_KEY}/amiQueueAdd.php`, formData);

//                 // Check the response from the PHP script
//                 if (phpResponse.data.status === 'success') {
//                     res.status(200).json({ message: 'Item inserted and queue added successfully' });
//                 } else {
//                     res.status(500).json({ message: 'Failed to add queue via AMI', details: phpResponse.data });
//                 }
//             } catch (phpError) {
//                 console.error('Error adding queue via AMI:', phpError);
//                 res.status(500).json({ message: 'Failed to add queue via AMI', error: phpError.message });
//             }
//         }
//     });
// });

router.post('/addNewQueue', upload.single('profilePicture'), (req, res) => {
    const queueName = req.body.queueName;

    const sqlInsertQueue = "INSERT INTO asterisk.queues (name, context, strategy, timeout, retry, wrapuptime, ringinuse) VALUES (?,?,?,?,?,?,?);";
    db.query(sqlInsertQueue, [queueName, 'from_external', 'leastrecent', 15, 1, 300, 'no'], async (err, result) => {
        if (err) {
            console.log(err);
            res.status(500).json({ message: 'Failed to insert item' });
        } else {
            res.status(200).json({ message: 'Item inserted and queue added successfully' });
        }
    });
});

module.exports = router;
