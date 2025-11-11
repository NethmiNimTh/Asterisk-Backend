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

// update extensions data
router.put(`/updateExtensions/:itemId`, upload.single('profilePicture'), (req, res) => {
    const id = req.params.itemId;
    const {
        firstName,
        lastName,
        mobileNumber,
        email,
        username,
        host,
        extensionNumber,
        password,
    } = req.body;

    let profilePicture = null; // Initialize profilePicture to null

    if (req.file) {
        // If a file was uploaded, set profilePicture to the filename
        profilePicture = req.file.filename;

        const sqlExtensionUpdate = "UPDATE users SET firstName = ?, lastName = ?, mobileNumber = ?, email = ?, username = ?, host = ?, extension = ?, password = ?, profile_picture = ? WHERE id = ?";
        db.query(sqlExtensionUpdate, [firstName, lastName, mobileNumber, email, username, host, extensionNumber, password, profilePicture, id], (err, result) => {
            if (err) {
                console.error('Error updating user:', err);
                res.status(500).send('Error updating user'); // Send error response
            } else {
                console.log('User updated successfully');
                res.status(200).send('User updated successfully'); // Send success response
            }
        });

    } else {
        // If no file was uploaded, retrieve the default profile picture filename
        const sqlGetProfilePicture = "SELECT profile_picture FROM users WHERE id = ?";
        db.query(sqlGetProfilePicture, [id], (err, result) => {
            profilePicture = result[0].profile_picture;
            const sqlExtensionUpdate = "UPDATE users SET firstName = ?, lastName = ?, mobileNumber = ?, email = ?, username = ?, host = ?, extension = ?, password = ?, profile_picture = ? WHERE id = ?";
            db.query(sqlExtensionUpdate, [firstName, lastName, mobileNumber, email, username, host, extensionNumber, password, profilePicture, id], (err, result) => {
                if (err) {
                    console.error('Error updating user:', err);
                    res.status(500).send('Error updating user'); // Send error response
                } else {
                    console.log('User updated successfully');
                    res.status(200).send('User updated successfully'); // Send success response
                }
            });

        });
    }
});

module.exports = router;