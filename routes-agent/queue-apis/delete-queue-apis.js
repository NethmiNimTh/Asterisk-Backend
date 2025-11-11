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

// get extensions data
router.delete('/deleteQueue/:queueName', (req, res) => {

    const queueName = req.params.queueName
    // console.log('queue name is:', queueName);
    const sqlDeleteQueue = "DELETE FROM asterisk.queues WHERE name = ?;"
    db.query(sqlDeleteQueue, queueName, (err, result) => {
        if (err) {
            // console.log(err);
            res.status(500).json({ message: 'Failed to delete item' });
        } else {
            // console.log(result);
            res.status(200).json({ message: 'Item deleted successfully' });
        }
    });
})

module.exports = router;