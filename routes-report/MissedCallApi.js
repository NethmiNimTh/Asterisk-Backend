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
      SELECT calldate,src,dcontext,duration,disposition,uniqueid,dst FROM asterisk.queue_log q 
LEFT JOIN asterisk.cdr c ON q.callid= c.uniqueid
WHERE q.event LIKE '%ABANDON%'
GROUP BY q.callid
ORDER BY q.time DESC;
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