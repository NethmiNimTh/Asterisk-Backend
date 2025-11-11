const express = require('express');
const router = express.Router();
const mysql = require('mysql');
const { formatDate } = require('../../format-date');
const multer = require('multer');
const path = require('path');
require('dotenv').config();
const db = require('../../db');
const { FILE_PATH } = require('../../config');
const { encrypt } = require('../../routes-core/login-apis/veryfy-token');

const storage = multer.diskStorage({
    destination: (req, file, cb) => {
        cb(null, `${FILE_PATH}`);
    },
    filename: (req, file, cb) => {
        const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
        cb(null, file.fieldname + '-' + uniqueSuffix + path.extname(file.originalname));
    }
});

const upload = multer({ storage: storage });

router.post('/addExtensions', upload.single('profilePicture'), async (req, res) => {
    const profilePicture = req.file.filename;
    const { firstName, lastName, mobile, email, username, host, extensionNumber } = req.body;
    const rawPassword = req.body.password;
    const password = encrypt(rawPassword);
    const selectedItems = req.body.selectedItems;

    console.log('password is: ', password, 'selected items are: ', selectedItems);

    const checkExistingUser = "SELECT * FROM asterisk_cdr_rports.users WHERE extension = ? OR username = ?;";
    db.query(checkExistingUser, [extensionNumber, username], (err, results) => {
        if (err) {
            console.log(err);
            res.status(500).json({ message: 'Database query error' });
            return;
        }
        if (results.length > 0) {
            res.status(400).json({ message: 'Extension number or username already exists' });
            return;
        }


        const sqlInsertExtension = "INSERT INTO asterisk_cdr_rports.users (firstName, lastName, extension, username, password, mobileNumber, email, role,profile_picture) VALUES (?,?,?,?,?,?,?,?,?);";
        db.query(sqlInsertExtension, [firstName, lastName, extensionNumber, username, password, mobile, email, 'agent', profilePicture], async (err, result) => {
            if (err) {
                console.log(err);
                res.status(500).json({ message: 'Failed to insert item' });
                return;
            }
            const sqlInsertEndpoint = "INSERT INTO asterisk.ps_endpoints (id, transport, aors, auth, context, disallow, allow, direct_media, force_rport, ice_support, rewrite_contact, webrtc, media_encryption, dtls_auto_generate_cert, dtls_verify, dtls_setup) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?);";
            db.query(sqlInsertEndpoint, [extensionNumber, 'transport-wss', extensionNumber, extensionNumber, 'from_external', 'all', 'opus,ulaw', 'no', 'yes', 'yes', 'yes', 'yes', 'dtls', 'yes', 'fingerprint', 'actpass'], async (err, result) => {
                if (err) {
                    console.log(err);
                    res.status(500).json({ message: 'Failed to insert item' });
                    return;
                }
                const sqlInsertAuths = "INSERT INTO asterisk.ps_auths (id, auth_type, password, username) VALUES (?,?,?,?);";
                db.query(sqlInsertAuths, [extensionNumber, 'userpass', password, extensionNumber], async (err, result) => {
                    if (err) {
                        console.log(err);
                        res.status(500).json({ message: 'Failed to insert item' });
                        return;
                    }
                    const sqlInsertAors = "INSERT INTO asterisk.ps_aors (id, max_contacts, remove_existing) VALUES (?,?,?);";
                    db.query(sqlInsertAors, [extensionNumber, 100, 'yes'], async (err, result) => {
                        if (err) {
                            console.log(err);
                            res.status(500).json({ message: 'Failed to insert item' });
                            return;
                        }
                        const createAccessTable = `CREATE TABLE IF NOT EXISTS asterisk_cdr_rports.agent_Application_Access (
                                        id INT(11) NOT NULL AUTO_INCREMENT,
                                        extension INT(11) NOT NULL,
                                        inbound VARCHAR(100) NULL,
                                        outbound VARCHAR(100) NULL,
                                        Create_by VARCHAR(100) NULL,
                                        Create_at DATETIME DEFAULT CURRENT_TIMESTAMP,
                                        PRIMARY KEY (id)
                                    );`;
                        db.query(createAccessTable, async (err, result) => {
                            if (err) {
                                console.log(err);
                                res.status(500).json({ message: 'Failed to insert item' });
                                return;
                            }
                            const sqlInsertAccess = "INSERT INTO asterisk_cdr_rports.agent_Application_Access (extension, inbound, outbound, Create_by) VALUES (?,?,?,?);";
                            db.query(sqlInsertAccess, [extensionNumber, selectedItems.includes('Inbound Managing') ? '1' : '0', selectedItems.includes('Outbound Managing') ? '1' : '0', 'admin'], (err, result) => {
                                if (err) {
                                    console.log(err);
                                    res.status(500).json({ message: 'Failed to insert item' });
                                    return;
                                }
                                res.status(200).json({ message: 'All items inserted successfully' });
                            });
                        });
                    });
                });
            });
        });
    });
});

module.exports = router;
