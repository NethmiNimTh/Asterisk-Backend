const express = require('express');
const router = express.Router();
const mysql = require('mysql');
const { formatDate } = require('../../format-date');
require('dotenv').config();

// Create a MySQL connection pool
const db = require('../../db');

// get abondend call chart data 
router.get('/getQuickDateRange', (req, res) => {

    let { startDate, endDate, dateRange, yesterday, method, user_id, destination_number, comment } = req.query;
    
    // Build the SQL query with proper WHERE clause
    let sqlQuickDateRangeData;
    let queryParams = [];

    console.log('Received query parameters:', { startDate, endDate, dateRange, yesterday, method, user_id, destination_number, comment });


    if (endDate) {
        // If both start and end dates are provided
        sqlQuickDateRangeData = `
            SELECT uniqueid, calldate, src, duration
            FROM asterisk.cdr 
            WHERE calldate >= ? AND calldate <= ? 
            GROUP BY uniqueid 
            ORDER BY calldate DESC;
        `;
        queryParams = [startDate, endDate];
    } else if (startDate && !endDate) {
        // If only start date is provided
        sqlQuickDateRangeData = `
            SELECT uniqueid, calldate, src, duration
            FROM asterisk.cdr 
            WHERE calldate >= ? 
            GROUP BY uniqueid 
            ORDER BY calldate DESC
        `;
        queryParams = [startDate];
    } else if (dateRange && yesterday === 'false') {
        sqlQuickDateRangeData = `
            SELECT uniqueid, calldate, src, duration
            FROM asterisk.cdr 
            WHERE calldate >= ? 
            GROUP BY uniqueid 
            ORDER BY calldate DESC
        `;
        queryParams = [dateRange];
    } else if (dateRange && yesterday === 'true') {
        const dateRangeStart = new Date(dateRange);
        const dateRangeEndDate = new Date(dateRangeStart);
        endDate.setDate(dateRangeStart.getDate() + 1); // Add 1 day

        sqlQuickDateRangeData = `
        SELECT uniqueid, calldate, src, duration
            FROM asterisk.cdr 
        WHERE calldate >= ? AND calldate < ?  -- use < to avoid overlap
        GROUP BY uniqueid 
        ORDER BY calldate DESC
    `;
        queryParams = [dateRangeStart, dateRangeEndDate];
    }

    db.query(sqlQuickDateRangeData, queryParams, (err, result) => {
        if (err) {
            console.error('Database query error:', err);
            return res.status(500).json({ error: 'Internal Server Error' });
        }

        // Check if result exists and is an array
        if (!result || !Array.isArray(result)) {
            return res.status(200).json([]);
        }

        // Modify each result object to format the calldate field
        // const formattedResults = result.map(row => ({
        //     ...row,
        //     calldate: formatDate(row.calldate) // Format the actual field name from DB  row.call_date = formatDate(row.call_date);
        // }));

        result.forEach(row => {
            // Format the call_date to match 'YYYY-MM-DD'
            row.call_date = formatDate(row.call_date);
        });

        res.status(200).json(result);
        // console.log(formattedResults);
        //console.log(`Returned ${formattedResults.length} records`);
    });
});


module.exports = router;