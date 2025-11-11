const express = require('express');
const router = express.Router();
const db = require('../../db');
const { formatDate } = require('../../format-date');
require('dotenv').config();

router.get('/getAdvancedDateRange', (req, res) => {
    let { startDate, endDate, dateRange, uniqueid, customTime, ani, disposition } = req.query;

    //console.log('Received query parameters:', { startDate, endDate, dateRange, uniqueid, customTime, ani, disposition });

    if (endDate) {
        const end = new Date(endDate);          // Convert to Date object
        end.setDate(end.getDate() + 1);         // Add one day
        endDate = end.toISOString().slice(0, 10); // Format as 'YYYY-MM-DD'
    }

    let sql = `
        SELECT uniqueid, calldate, src, duration
            FROM asterisk.cdr 
    `;

    const conditions = [];
    const queryParams = [];

    // Add conditions dynamically
    if (startDate) {
        conditions.push("calldate >= ?");
        queryParams.push(startDate);
    }

    if (endDate) {
        conditions.push("calldate <= ?");
        queryParams.push(endDate);
    }

    if (dateRange && !startDate && !endDate) {
        conditions.push("calldate >= ?");
        queryParams.push(dateRange);
    }

    if (uniqueid) {
        conditions.push("destination_number = ?");
        queryParams.push(uniqueid);
    }

    if (ani) {
        conditions.push("src LIKE ?");
        queryParams.push(`%${ani}%`);
    }

    if (customTime) {
        conditions.push("duration >= ?");
        queryParams.push(customTime);
    }

    if (disposition) {
        conditions.push("disposition = ?");
        queryParams.push(disposition);
    }

    // Finalize WHERE clause
    if (conditions.length > 0) {
        sql += " WHERE " + conditions.join(" AND ");
    }

    sql += " GROUP BY uniqueid ORDER BY calldate DESC";

    db.query(sql, queryParams, (err, result) => {
        if (err) {
            console.error('Database query error:', err);
            return res.status(500).json({ error: 'Internal Server Error' });
        }

        if (!result || !Array.isArray(result)) {
            return res.status(200).json([]);
        }

        // const formattedResults = result.map(row => ({
        //     ...row,
        //     calldate: formatDate(row.calldate)
        // }));

        result.forEach(row => {
            // Format the call_date to match 'YYYY-MM-DD'
            row.call_date = formatDate(row.call_date);
        });

        //console.log(`Returned ${formattedResults.length} records`);
        res.status(200).json(result);
    });
});

module.exports = router;
