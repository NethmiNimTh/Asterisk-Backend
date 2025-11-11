const express = require('express');
const router = express.Router();
const mysql = require('mysql');
const { formatDate } = require('../../format-date');
require('dotenv').config();

// Create a MySQL connection pool
const db = require('../../db');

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

router.get('/getMainChart/:extensionNumber', async (req, res) => {
    const extensionNumber = req.params.extensionNumber;

    const sqlMainChartGet = `
        WITH RECURSIVE DateRange AS (
    SELECT CURDATE() - INTERVAL 6 DAY AS call_date
    UNION ALL
    SELECT call_date + INTERVAL 1 DAY
    FROM DateRange
    WHERE call_date + INTERVAL 1 DAY <= CURDATE()
        )
        SELECT 
            dr.call_date, 
            IFNULL(COUNT(DISTINCT cdr.uniqueid), 0) AS call_count
        FROM 
            DateRange dr
        LEFT JOIN 
            asterisk.cdr cdr
            ON DATE(cdr.calldate) = dr.call_date
            AND cdr.disposition = 'ANSWERED'
            AND cdr.dstchannel LIKE ?
        WHERE 
            dr.call_date >= CURDATE() - INTERVAL 6 DAY
            AND dr.call_date <= CURDATE()
        GROUP BY 
            dr.call_date
        ORDER BY 
            dr.call_date;

    `;

    const getMainOutBoundChart = `
        WITH RECURSIVE DateRange AS (
    SELECT CURDATE() - INTERVAL 6 DAY AS call_date
    UNION ALL
    SELECT call_date + INTERVAL 1 DAY
    FROM DateRange
    WHERE call_date + INTERVAL 1 DAY <= CURDATE()
)
SELECT 
    dr.call_date, 
    IFNULL(COUNT(DISTINCT cdr.uniqueid), 0) AS call_count
FROM 
    DateRange dr
LEFT JOIN 
    asterisk.cdr cdr
    ON DATE(cdr.calldate) = dr.call_date
    AND cdr.disposition = 'ANSWERED'
    AND cdr.lastapp = 'Dial'
    AND cdr.channel LIKE ?
WHERE 
    dr.call_date >= CURDATE() - INTERVAL 6 DAY
    AND dr.call_date <= CURDATE()
GROUP BY 
    dr.call_date
ORDER BY 
    dr.call_date;

    `;

    const getMainMissedCallChart = `
        WITH RECURSIVE DateRange AS (
    SELECT CURDATE() - INTERVAL 6 DAY AS call_date
    UNION ALL
    SELECT call_date + INTERVAL 1 DAY
    FROM DateRange
    WHERE call_date + INTERVAL 1 DAY <= CURDATE()
)
SELECT 
    dr.call_date, 
    IFNULL(COUNT(DISTINCT cdr.uniqueid), 0) AS call_count
FROM 
    DateRange dr
LEFT JOIN 
    asterisk_cdr_rports.cdr cdr
    ON DATE(cdr.calldate) = dr.call_date
    AND cdr.uniqueid NOT IN (
        SELECT sub_cdr.uniqueid
        FROM asterisk_cdr_rports.cdr sub_cdr
        WHERE sub_cdr.disposition = 'ANSWER'
        AND sub_cdr.calldate >= DATE_SUB(CURDATE(), INTERVAL 6 DAY)
        AND sub_cdr.calldate < DATE_ADD(CURDATE(), INTERVAL 1 DAY)
    )
    AND cdr.disposition = 'NO ANSWER'
    AND cdr.dstchannel LIKE ?
WHERE 
    dr.call_date >= CURDATE() - INTERVAL 6 DAY
    AND dr.call_date <= CURDATE()
GROUP BY 
    dr.call_date
ORDER BY 
    dr.call_date;

    `;

    try {
        const inboundResult = await queryAsync(sqlMainChartGet, [`%${extensionNumber}%`]);
        const outboundResult = await queryAsync(getMainOutBoundChart, [`%${extensionNumber}%`]);
        const missedCallResult = await queryAsync(getMainMissedCallChart, [`%${extensionNumber}%`]);

        // Process and structure the results
        const formatResult = (result, label) => {
            return result.map(row => ({
                date: formatDate(row.call_date),
                call_count: row.call_count
            }));
        };

        const response = {
            inbound: inboundResult.length > 0 ? formatResult(inboundResult, 'inbound') : [],
            outbound: outboundResult.length > 0 ? formatResult(outboundResult, 'outbound') : [],
            missed: missedCallResult.length > 0 ? formatResult(missedCallResult, 'missed') : []
        };


        res.send(response);
        // console.log(response);
    } catch (err) {
        console.error(err);
        res.status(500).send('Internal Server Error');
    }
});

module.exports = router;
