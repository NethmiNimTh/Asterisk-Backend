// const express = require('express');
// const router = express.Router();
// const { formatDate } = require('../Utills/Utills'); // Importing formatDate function
// require('dotenv').config();

// // Create a MySQL connection pool
// const db = require('../db');

// router.get('/', (req, res) => {
//     const { startDate, endDate } = req.query;
//     const formattedStartDate = formatDate(startDate);
//     const formattedEndDate = formatDate(endDate);

//     const sqlGet = `CALL spGetAbandonedCallData(?, ?)`;

//     db.query(sqlGet, [formattedStartDate, formattedEndDate], (err, result) => {
//         if (err) {
//             console.error('Error fetching data:', err);
//             res.status(500).json({ error: 'Error fetching data' });
//         } else {
//             // Stored procedure result is returned as an array of arrays, the first array contains the actual result set.
//             const data = result[0];

//             data.forEach(entry => {
//                 entry.calldate = formatDate(entry.calldate);
//             });

//             res.status(200).json(data);
//         }
//     });
// });

// module.exports = router;



const express = require('express');
const router = express.Router();
const { formatDate } = require('../Utills/Utills'); 
require('dotenv').config();


const db = require('../db');

router.get('/', (req, res) => {
    const { startDate, endDate } = req.query;
    const formattedStartDate = formatDate(startDate);
    const formattedEndDate = formatDate(endDate);

    const sqlGet = `
       SELECT C.calldate, C.src, C.dcontext, CONCAT_WS(' ', U.firstName, U.lastName) AS agentFullName, 
               C.duration, C.disposition, C.uniqueid AS destination_number, C.dst AS userfiled 
        FROM cdr C 
        LEFT JOIN users U 
        ON SUBSTRING_INDEX(SUBSTRING_INDEX(C.dstchannel, '-', 1), '/', -1) = U.extension
        WHERE channel LIKE '%gw-oneaccess%' 
          AND (C.calldate BETWEEN ? AND ?)
        ORDER BY calldate DESC;
    `;

    db.query(sqlGet, [formattedStartDate, formattedEndDate], (err, result) => {
        if (err) {
            console.error('Error fetching data:', err);
            res.status(500).json({ error: 'Error fetching data' });
        } else {
            const data = result.map(entry => ({
                ...entry,
                calldate: formatDate(entry.calldate) 
            }));

            res.status(200).json(data);
        }
    });
});

module.exports = router;
