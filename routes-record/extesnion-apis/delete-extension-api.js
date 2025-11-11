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

router.delete('/deleteExtension/:selectedItemId', async (req, res) => {
    const extension = req.params.selectedItemId;
    const sqlDeleteExtension = "DELETE FROM users WHERE extension = ?;";

    try {
        await queryAsync(sqlDeleteExtension, [extension]);

        const sqlDeleteEndpoint = "DELETE FROM asterisk.ps_endpoints WHERE id = ?;";
        await queryAsync(sqlDeleteEndpoint, [extension]);

        const sqlDeleteAuths = "DELETE FROM asterisk.ps_auths WHERE id = ?;";
        await queryAsync(sqlDeleteAuths, [extension]);

        const sqlDeleteAors = "DELETE FROM asterisk.ps_aors WHERE id = ?;";
        await queryAsync(sqlDeleteAors, [extension]);

        res.status(200).json({ message: 'Extension and related items deleted successfully' });

    } catch (err) {
        console.log(err);
        res.status(500).json({ message: 'Failed to delete items', error: err.message });
    }
});

// get extensions data
// router.delete('/deleteExtension/:selectedItemId', (req, res) => {
//     const selectedItemId = req.params.selectedItemId
//     const sqlDeleteExtension = "DELETE FROM users WHERE extension = ?;"


//     db.query(sqlDeleteExtension, selectedItemId, (err, result) => {
//         if (err) {
//             console.log(err);
//             res.status(500).json({ message: 'Failed to delete item' });
//         } else {
//             // console.log(result);
//             res.status(200).json({ message: 'Item deleted successfully' });
//         }
//     });
// })


module.exports = router;