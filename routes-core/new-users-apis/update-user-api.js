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

const queryAsync = (query, params) => {
    return new Promise((resolve, reject) => {
        db.query(query, params, (err, result) => {
            if (err) {
                reject(err);
            } else {
                resolve(result);
            }
        });
    });
};

// update extensions data
router.put('/updateUserExtensions/:extension', upload.single('profilePicture'), async (req, res) => {
    const extension = req.params.extension;
    const {
        firstName,
        lastName,
        mobileNumber,
        email,
        username,
        host,
        password,
    } = req.body;

    let profilePicture = null;

    if (req.file) {
        // If a file was uploaded, set profilePicture to the filename
        profilePicture = req.file.filename;

        const sqlExtensionUpdate = "UPDATE users SET firstName = ?, lastName = ?, mobileNumber = ?, email = ?, username = ?, host = ?, password = ?, profile_picture = ? WHERE extension = ?";

        try {
            await queryAsync(sqlExtensionUpdate, [firstName, lastName, mobileNumber, email, username, host, password, profilePicture, extension]);

            const sqlUpdateEndpoint = "UPDATE asterisk.ps_auths SET password = ? WHERE id = ?;";
            await queryAsync(sqlUpdateEndpoint, [password, extension]);

            res.status(200).json({ message: 'Extension and related items updated successfully' });
        } catch (err) {
            console.log(err);
            res.status(500).json({ message: 'Failed to update items', error: err.message });
        }
    } else {
        // If no file was uploaded, retrieve the default profile picture filename
        const sqlGetProfilePicture = "SELECT profile_picture FROM users WHERE extension = ?";

        db.query(sqlGetProfilePicture, [extension], async (err, result) => {
            if (err) {
                console.log(err);
                res.status(500).json({ message: 'Failed to retrieve profile picture', error: err.message });
                return;
            }

            profilePicture = result[0].profile_picture;

            const sqlExtensionUpdate = "UPDATE users SET firstName = ?, lastName = ?, mobileNumber = ?, email = ?, username = ?, host = ?, password = ?, profile_picture = ? WHERE extension = ?";

            try {
                await queryAsync(sqlExtensionUpdate, [firstName, lastName, mobileNumber, email, username, host, password, profilePicture, extension]);

                const sqlUpdateEndpoint = "UPDATE asterisk.ps_auths SET password = ? WHERE id = ?;";
                await queryAsync(sqlUpdateEndpoint, [password, extension]);

                res.status(200).json({ message: 'Extension and related items updated successfully' });
            } catch (err) {
                console.log(err);
                res.status(500).json({ message: 'Failed to update items', error: err.message });
            }
        });
    }
});

module.exports = router;