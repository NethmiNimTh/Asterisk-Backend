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

router.put(`/updateMyProfile/:itemId`, upload.single('profilePicture'), (req, res) => {
    const id = req.params.itemId;
    const {
        firstName,
        lastName,
        mobileNumber,
        email,
        extensionNumber,
        selectedItems
    } = req.body;

    console.log('Update My Profile API called ', selectedItems);

    let profilePicture = null; // Initialize profilePicture to null

    if (selectedItems) {
        if (req.file) {
            // If a file was uploaded, set profilePicture to the filename
            profilePicture = req.file.filename;

            const sqlExtensionUpdate = "UPDATE asterisk_cdr_rports.users SET firstName = ?, lastName = ?, mobileNumber = ?, email = ?, profile_picture = ? WHERE id = ?";
            db.query(sqlExtensionUpdate, [firstName, lastName, mobileNumber, email, profilePicture, id], (err, result) => {
                if (err) {
                    console.error('Error updating user:', err);
                    res.status(500).send('Error updating user'); // Send error response
                    return;
                }
                const sqlInsertAppAccess = "UPDATE asterisk_cdr_rports.admin_Application_Access SET Core = ?, Record = ?, Report = ? WHERE extension = ? ;";
                db.query(sqlInsertAppAccess, [selectedItems.includes('Core') ? '1' : '0', selectedItems.includes('Record') ? '1' : '0', selectedItems.includes('Report') ? '1' : '0', extensionNumber], (err, result) => {
                    if (err) {
                        console.log(err);
                        res.status(500).json({ message: 'Failed to Update item' });
                        return;
                    }
                    // console.log(result);
                    res.status(200).json({ message: 'Item Update successfully' });
                });
            });

        } else {
            // If no file was uploaded, retrieve the default profile picture filename
            const sqlGetProfilePicture = "SELECT profile_picture FROM users WHERE id = ?";
            db.query(sqlGetProfilePicture, [id], (err, result) => {
                profilePicture = result[0].profile_picture;
                const sqlExtensionUpdate = "UPDATE asterisk_cdr_rports.users SET firstName = ?, lastName = ?, mobileNumber = ?, email = ?, profile_picture = ? WHERE id = ?";
                db.query(sqlExtensionUpdate, [firstName, lastName, mobileNumber, email, profilePicture, id], (err, result) => {
                    if (err) {
                        console.error('Error updating user:', err);
                        res.status(500).send('Error updating user'); // Send error response
                        return;
                    }
                    const sqlInsertAppAccess = "UPDATE asterisk_cdr_rports.admin_Application_Access SET Core = ?, Record = ?, Report = ? WHERE extension = ? ;";
                    db.query(sqlInsertAppAccess, [selectedItems.includes('Core') ? '1' : '0', selectedItems.includes('Record') ? '1' : '0', selectedItems.includes('Report') ? '1' : '0', extensionNumber], (err, result) => {
                        if (err) {
                            console.log(err);
                            res.status(500).json({ message: 'Failed to update item' });
                            return;
                        }
                        // console.log(result);
                        res.status(200).json({ message: 'Item Update successfully' });
                    });
                });

            });
        }
    } else {
        if (req.file) {
            // If a file was uploaded, set profilePicture to the filename
            profilePicture = req.file.filename;

            const sqlExtensionUpdate = "UPDATE asterisk_cdr_rports.users SET firstName = ?, lastName = ?, mobileNumber = ?, email = ?, profile_picture = ? WHERE id = ?";
            db.query(sqlExtensionUpdate, [firstName, lastName, mobileNumber, email, profilePicture, id], (err, result) => {
                if (err) {
                    console.error('Error updating user:', err);
                    res.status(500).send('Error updating user'); // Send error response
                    return;
                }

                // console.log(result);
                res.status(200).json({ message: 'Item Update successfully' });

            });

        } else {
            // If no file was uploaded, retrieve the default profile picture filename
            const sqlGetProfilePicture = "SELECT profile_picture FROM users WHERE id = ?";
            db.query(sqlGetProfilePicture, [id], (err, result) => {
                profilePicture = result[0].profile_picture;
                const sqlExtensionUpdate = "UPDATE asterisk_cdr_rports.users SET firstName = ?, lastName = ?, mobileNumber = ?, email = ?, profile_picture = ? WHERE id = ?";
                db.query(sqlExtensionUpdate, [firstName, lastName, mobileNumber, email, profilePicture, id], (err, result) => {
                    if (err) {
                        console.error('Error updating user:', err);
                        res.status(500).send('Error updating user'); // Send error response
                        return;
                    }

                    // console.log(result);
                    res.status(200).json({ message: 'Item Update successfully' });

                });

            });
        }
    }

});

module.exports = router;