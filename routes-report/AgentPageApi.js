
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
        SELECT         
            C.calldate,  
            C.dcontext,  
            C.userfield, 
            C.src,       
            C.duration,
            C.disposition,
            CONCAT_WS(' ', U.firstName, U.lastName) AS agent,
            U.queuename
        FROM asterisk.cdr C 
        LEFT JOIN (SELECT U.firstName,U.lastName,Q.queuename,U.extension FROM asterisk.queue_log Q LEFT JOIN asterisk_cdr_rports.users U ON Q.agent= U.extension) U 
        ON SUBSTRING_INDEX(SUBSTRING_INDEX(C.dstchannel, '-', 1), '/', -1) = U.extension
      WHERE channel like '%gw-oneaccess%'  AND calldate BETWEEN  ? AND ?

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
