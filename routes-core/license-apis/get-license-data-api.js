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

// get admin/manager data
router.get('/getLicenseData', (req, res) => {

    // exec('cat /sys/class/dmi/id/board_serial', (err, stdout, stderr) => {
    //     if (err) {
    //         console.error(`Error: ${err}`);
    //         return;
    //     }
    //     const motherboardId = stdout.trim();
    //     console.log(`Motherboard ID: ${motherboardId}`);
    // });

    testKey = encrypt('K936NBCV002USEMBZA6y2nw4h9#uiwp2025102120251031000000020000')
    console.log('Test Key:', testKey);

    exec('wmic baseboard get serialnumber', (err, stdout, stderr) => {
        if (err) {
            console.error(`Error: ${err}`);
            return;
        }
        const lines = stdout.trim().split("\n");
        const motherboardId = lines[1]?.trim();
        console.log(`Motherboard ID: ${motherboardId}`);
    });

    const getLicenseData = `SELECT * FROM asterisk_cdr_rports.licence_data ORDER BY created_at DESC;`

    // Execute the SQL query
    db.query(getLicenseData, (err, result) => {
        if (err) {
            return res.status(500).send('Internal Server Error');
        }
        const stopText = 'ZA6y2nw4h9#uiwp';
        const decryptedResult = result.map(row => {
            let decryptedKey = '';
            let appliedDate = '';
            try {
                decryptedKey = decrypt(row.licence_key);
                appliedDate = formatDate(row.created_at);
            } catch (e) {
                console.error('Error decrypting license:', e);
            }

            // 🧠 Extract parts from the decrypted key
            let motherboardId = '';
            let startDate = '';
            let endDate = '';
            let supervisorCount = '';
            let inboundAgentCount = '';
            let outboundAgentCount = '';
            let remainingDays = '';
            let status = '';
            

            const stopIndex = decryptedKey.indexOf(stopText);
            if (stopIndex !== -1) {
                motherboardId = decryptedKey.substring(0, stopIndex);
                const startPos = stopIndex + stopText.length;

                // Start Date (8 chars)
                startDate = decryptedKey.substring(startPos, startPos + 8);

                // End Date (8 chars after start date)
                endDate = decryptedKey.substring(startPos + 8, startPos + 16);

                // Supervisor Count (2 chars)
                supervisorCount = decryptedKey.substring(startPos + 16, startPos + 20);

                // Agent Count (2 chars)
                inboundAgentCount = decryptedKey.substring(startPos + 20, startPos + 24);

                outboundAgentCount = decryptedKey.substring(startPos + 24, startPos + 28);

                // ✅ Calculate remaining days
                const endDateObj = new Date(
                    endDate.substring(0, 4),
                    Number(endDate.substring(4, 6)) - 1,
                    endDate.substring(6, 8)
                );
                const currentDate = new Date();
                const timeDiff = endDateObj - currentDate;
                remainingDays = Math.ceil(timeDiff / (1000 * 60 * 60 * 24));

                if (remainingDays < 0) {
                    remainingDays = 0;
                    status = 1; // Expired;
                } else if (remainingDays >= 0 && remainingDays <= 15) {
                    status = 2; // Near Expiry
                }else {
                    status = 0; // Active
                }
            }

            console.log('Motherboard ID:', motherboardId);
            console.log('Start Date:', startDate);
            console.log('End Date:', endDate);
            console.log('Supervisor Count:', supervisorCount);
            console.log('Agent Count:', inboundAgentCount + outboundAgentCount);
            console.log('Remaining Days:', remainingDays);
            console.log('Status:', status);

            return {
                ...row,
                license_key: decryptedKey,
                motherboard_id: motherboardId,
                start_date: formatLicenseDate(startDate, 'YYYY MMM DD'),
                end_date: formatLicenseDate(endDate, 'YYYY MMM DD'),
                supervisor_count: parseInt(supervisorCount, 10),
                inbound_count: parseInt(inboundAgentCount,10),
                outbound_count: parseInt(outboundAgentCount,10),
                remaining_days: remainingDays,
                status: status,
                applied_date: appliedDate
            };
        });

        res.status(200).json(decryptedResult);
    });
});


module.exports = router;