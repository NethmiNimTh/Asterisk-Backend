const express = require('express');
const router = express.Router();
const mysql = require('mysql');
const { formatDate } = require('../../format-date');
const multer = require('multer');
const path = require('path');
require('dotenv').config();
const decrypt = require('../login-apis/veryfy-token').decrypt;
const encrypt = require('../login-apis/veryfy-token').encrypt;
const { exec } = require("child_process");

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

function formatLicenseDate(dateStr) {
    const year = dateStr.substring(0, 4);
    const month = dateStr.substring(4, 6);
    const day = dateStr.substring(6, 8);

    const dateObj = new Date(year, Number(month) - 1, day);

    // Format date like "2025 Oct 09"
    let formatted = dateObj.toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'short',
        day: '2-digit'
    });

    // Remove any commas from the formatted string
    formatted = formatted.replace(/,/g, '');

    return formatted;
}

function getMotherboardId(callback) {
    // Try Linux command first
    exec('cat /sys/class/dmi/id/board_serial', (err, stdout) => {
        if (!err && stdout.trim()) {
            return callback(null, stdout.trim());
        }

        // If Linux command fails, try Windows command
        exec('wmic baseboard get serialnumber', (winErr, winStdout) => {
            if (!winErr && winStdout.trim()) {
                const lines = winStdout.trim().split('\n');
                const id = lines[1]?.trim();
                if (id) {
                    return callback(null, id);
                }
            }

            // If both fail, return error
            return callback(new Error('Unable to retrieve motherboard ID'));
        });
    });
}

const getLicenseData = (key, callback) => {

    let originalMotherboardId = '';

    getMotherboardId((err, id) => {
        if (err) {
            console.error('Error getting motherboard ID:', err);
            return callback(new Error('Internal Server Error - Error Code : 0X0001'));
        } else {
            originalMotherboardId = id;
            console.log('Original Motherboard ID:', originalMotherboardId);
        }

        let newLicenseKey = '';
        if (key) {
            try {
                newLicenseKey = key;
            } catch (e) {
                console.error('Error decrypting provided license key:', e);
                return callback(new Error('Internal Server Error - Error Code : 0X0003'));
            }
        }
        const stopText = 'ZA6y2nw4h9#uiwp';
        let supervisorCount = 0;
        let inboundAgentCount = 0;
        let outboundAgentCount = 0;


        try {
            console.log('Decrypted new license key:', newLicenseKey);
            const decryptedKey = decrypt(newLicenseKey);

            const stopIndex = decryptedKey.indexOf(stopText);

            if (stopIndex !== -1) {
                const motherboardId = decryptedKey.substring(0, stopIndex);
                const startPos = stopIndex + stopText.length;

                const startDate = decryptedKey.substring(startPos, startPos + 8);
                const endDate = decryptedKey.substring(startPos + 8, startPos + 16);
                const supervisorCount = Number(decryptedKey.substring(startPos + 16, startPos + 20));
                const inboundAgentCount = Number(decryptedKey.substring(startPos + 20, startPos + 24));
                const outboundAgentCount = Number(decryptedKey.substring(startPos + 24, startPos + 28));

                // Check expiry
                const endDateObj = new Date(
                    endDate.substring(0, 4),
                    Number(endDate.substring(4, 6)) - 1,
                    endDate.substring(6, 8)
                );
                const currentDate = new Date();
                const timeDiff = endDateObj - currentDate;
                const remainingDays = Math.ceil(timeDiff / (1000 * 60 * 60 * 24));

                if (remainingDays < 0) {
                    console.log(`Expired license key`);
                    callback(new Error('Wrong License Key! Please provide valid license key - Error Code 0X0005'), 400);
                    return; // Skip expired license
                }

                // Optionally check if motherboard ID matches
                if (motherboardId !== originalMotherboardId) {
                    console.log(`License does not match motherboard ID: ${motherboardId}`);
                    callback(new Error('Wrong License Key! Please provide valid license key - Error Code 0X0004'), 400);
                    return; // Skip mismatched motherboard
                }

            }
        } catch (e) {
            console.error('Error decrypting license:', e);
            return callback(new Error('Wrong License Key! Please provide valid license key - Error Code 0X0002'), 400);
        }

        // ✅ Return total supervisor count
        callback(null, supervisorCount + inboundAgentCount + outboundAgentCount);

    });
};

// get admin/manager data
router.put('/updateLicense', (req, res) => {

    const key = req.body.licenseKey || '';
    const id = req.body.id || '';
    console.log('Received License Key:', key, 'for ID:', id);

    if (!id) {
        return res.status(500).json({ message: 'Server Error' });
    }

    getLicenseData(key, (err, code, licenceCount) => {
        if (err) {
            console.error('Error getting license data:', err);
            return res.status(code || 500).send(err.message);
        }
        const sqlInsertLicense = "UPDATE asterisk_cdr_rports.licence_data SET licence_key = ? WHERE id = ?;";
        db.query(sqlInsertLicense, [key, id], (err, result) => {
            if (err) {
                console.log(err);
                return res.status(500).json({ message: 'Failed to insert license' });
            }
            console.log(result);
            res.status(200).json({ message: 'License Inserted successfully' });
        });
    });
});

module.exports = router;