const express = require('express');
const router = express.Router();
const mysql = require('mysql');
const { exec } = require('child_process');
const { formatDate } = require('../../format-date');
require('dotenv').config();


// Create a MySQL connection pool
const db = require('../../db');
const multer = require('multer');
const upload = multer();

// Promisified db.query function to handle asynchronous requests
const queryAsync = (query, params) => {
    return new Promise((resolve, reject) => {
        db.query(query, params, (error, results) => {
            if (error) return reject(error);
            resolve(results);
        });
    });
};

// Get extensions data
router.post('/postBlasterContacts', async (req, res) => {
    const { contacts, extensionNumber } = req.body;
    const tenantId = '1';

    console.log('contact data', contacts, ' ', extensionNumber);

    const value = contacts.map(contact => {
        let num = contact.mobile_no.toString().replace(/\s+/g, ''); // remove spaces

        // Remove +94 or 94 or leading 0
        if (num.startsWith('+94')) {
            num = num.slice(3);
        } else if (num.startsWith('94')) {
            num = num.slice(2);
        } else if (num.startsWith('0')) {
            num = num.slice(1);
        }

        const formattedMobileNo = '0' + num;

        return [
            formattedMobileNo,
            contact.name,
            tenantId,
            extensionNumber
        ];
    });


    const checkContactDataExist = 'SELECT * FROM asterisk_cdr_rports.blaster_contacts;';
    const postContactDetails = `INSERT INTO asterisk_cdr_rports.blaster_contacts (mobile_no, name, tenant_id, extension ) VALUES ?;`;

    try {
        // Use queryAsync to handle the query and capture results
        const result1 = await queryAsync(checkContactDataExist);
        console.log('Existing contacts:', result1);

        if (result1.length > 0) {
            // If contacts already exist, delete them
            const deleteContacts = 'DELETE FROM asterisk_cdr_rports.blaster_contacts;';
            await queryAsync(deleteContacts);
            console.log('Existing contacts deleted');

            try {
                // Insert new contacts
                const result = await queryAsync(postContactDetails, [value]);
                console.log('New contacts inserted:', result);

                // Send the results directly in the JSON response
                res.status(200).json({ message: 'All items inserted successfully', result });
            } catch (insertError) {
                console.error('Error inserting new contacts:', insertError);
                res.status(500).json({ message: 'Failed to insert new contacts', error: insertError.message });
            }
        } else {
            // If no contacts exist, insert new contacts directly
            const result = await queryAsync(postContactDetails, [value]);
            console.log('New contacts inserted:', result);

            // Send the results directly in the JSON response
            res.status(200).json({ message: 'All items inserted successfully', result });
        }

    } catch (err) {
        console.log(err);
        res.status(500).json({ message: 'Failed to insert items', error: err.message });
    }
});


module.exports = router;
