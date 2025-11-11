const express = require('express');
const router = express.Router();
const mysql = require('mysql');
const { formatDate } = require('../../format-date');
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
router.delete('/deleteExtension/:itemId', (req, res) => {
    const itemId = req.params.itemId
    const sqlDeleteExtension = "DELETE FROM users WHERE id = ?;"
    db.query(sqlDeleteExtension, itemId, (err, result) => {
        if (err) {
            console.log(err);
            res.status(500).json({ message: 'Failed to delete item' });
        } else {
            // console.log(result);
            res.status(200).json({ message: 'Item deleted successfully' });
        }
    });
})

module.exports = router;