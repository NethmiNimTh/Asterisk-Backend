// const express = require('express');
// const router = express.Router();
// const { formatDate } = require('../Utills/Utills'); // Importing formatDate function
// const mysql = require('mysql');
// require('dotenv').config();

// // Create a MySQL connection pool
// const db = require('../db');

// router.get('/', (req, res) => {
//     const { startDate, endDate } = req.query;
//     const formattedStartDate = formatDate(startDate);
//     const formattedEndDate = formatDate(endDate);
    

//     const sqlGet = `SELECT *, 
//     CASE 
//         WHEN cdr.dst = '2' THEN 'Call back' 
//         ELSE cdr.dst 
//     END AS destination_alias
// FROM asterisk_cdr_rports.cdr 
// WHERE cdr.dcontext = 'VoiceMail_CallBack' 
//     AND cdr.dst = '2'
//    AND calldate >= ? 
//   AND calldate <= ? 
// GROUP BY cdr.uniqueid
// ORDER BY calldate DESC;

//     `

//     db.query(sqlGet, [formattedStartDate, formattedEndDate], (err, result) => {
//         if (err) {
//             console.error('Error fetching data:', err);
//             res.status(500).json({ error: 'Error fetching data' });
//         } else {
//             result.forEach(entry => {
//                 entry.calldate = formatDate(entry.calldate);
//             });
//             res.status(200).json(result);
//         }
//     });
// });

// module.exports = router;

const express = require('express');
const router = express.Router();
const { formatDate } = require('../Utills/Utills'); // Importing formatDate function
require('dotenv').config();

// Create a MySQL connection pool
const db = require('../db');

router.get('/', (req, res) => {
    const { startDate, endDate } = req.query;
    const formattedStartDate = formatDate(startDate);
    const formattedEndDate = formatDate(endDate);

    const sqlGet = `CALL spGetCallBackData(?, ?)`;

    db.query(sqlGet, [formattedStartDate, formattedEndDate], (err, result) => {
        if (err) {
            console.error('Error fetching data:', err);
            res.status(500).json({ error: 'Error fetching data' });
        } else {
            // Stored procedure result is returned as an array of arrays, the first array contains the actual result set.
            const data = result[0];

            data.forEach(entry => {
                entry.calldate = formatDate(entry.calldate);
            });

            res.status(200).json(data);
        }
    });
});

module.exports = router;

