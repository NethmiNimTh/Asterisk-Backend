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

router.get(`/myprofile/:id`, (req, res) => {

    const id = req.params.id;

    const sqlGetProfileData = 'SELECT * FROM users WHERE id = ?;';

    // Execute the SQL query
    db.query(sqlGetProfileData, id, (err, result) => {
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