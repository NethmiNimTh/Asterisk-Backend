const express = require('express');
const router = express.Router();
const mysql = require('mysql');
const { formatDate } = require('../../format-date');
require('dotenv').config();

// Create a MySQL connection pool
const db = require('../../db');

// get abondend call chart data 
router.post('/addNewContact', (req, res) => {

    const { customerName, customerNumber, editName, editNumber, editId, delId, method } = req.body;
    console.log('Received query parameters:', { customerName, customerNumber, editName, editNumber, editId, delId, method });

    
    let last9Digits = null;

    if (customerNumber) {
        last9Digits = customerNumber.slice(-9);
        console.log('Last 9 digits from customerNumber:', last9Digits);
    } else if (editNumber) {
        last9Digits = editNumber.slice(-9);
        console.log('Last 9 digits from customerNumber:', last9Digits);
    }

    const sqlAddContact = `
        INSERT INTO asterisk_cdr_rports.contacts (name, phone_number) VALUES (?,?);`

    const sqlCreateTable = `
        CREATE TABLE IF NOT EXISTS asterisk_cdr_rports.contacts (
            id INT AUTO_INCREMENT PRIMARY KEY,
            name VARCHAR(255) NOT NULL,
            phone_number VARCHAR(20) NOT NULL,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        );`

    const sqlCheckExistingContact = `SELECT * FROM asterisk_cdr_rports.contacts WHERE RIGHT(REPLACE(REPLACE(REPLACE(phone_number, '+94', ''), '94', ''), '0', ''), 9) LIKE ? OR phone_number = ?;`

    const params = [`%${last9Digits}`, last9Digits];

    if (customerName && customerNumber) {
        try {
            db.query(sqlCreateTable, (err) => {
                if (err) {
                    console.error('Error creating contacts table:', err);
                    return res.status(500).json({ message: 'Failed to create contacts table' });
                }

                try {
                    db.query(sqlCheckExistingContact, params, (err, result) => {
                        console.log(sqlCheckExistingContact, params);
                        if (err) {
                            console.error('Error checking existing contact:', err);
                            return res.status(500).json({ message: 'Failed to check existing contact' });
                        }
                        if (result.length > 0) {
                            console.log('Contact already exists:', result);
                            return res.status(201).json({ message: 'Contact already exists' });
                        }
                        console.log('No existing contact found, proceeding to insert new contact');
                        db.query(sqlAddContact, [customerName, customerNumber], (err, result) => {
                            if (err) {
                                console.error('Error inserting new contact:', err);
                                return res.status(500).json({ message: 'Failed to insert new contact' });
                            }
                            console.log('New contact inserted successfully:', result);
                            res.status(200).json({ message: 'New contact added successfully' });
                        });
                    });
                } catch (error) {
                    console.error('Error in addNewContact:', error);
                    res.status(500).json({ message: 'Internal server error' });
                }


            }
            )
        } catch (error) {
            console.error('Error in addNewContact:', error);
            res.status(500).json({ message: 'Internal server error' });
        }
    }
    else if (editName && editNumber) {
        try {
            db.query(sqlCheckExistingContact, params, (err, result) => {
                if (err) {
                    console.error('Error checking existing contact:', err);
                    return res.status(500).json({ message: 'Failed to check existing contact' });
                }
                if (result.length > 0) {
                    console.log('Contact already exists:', result);
                    return res.status(201).json({ message: 'Contact already exists' });
                }
                console.log('No existing contact found, proceeding to insert new contact');
                db.query('UPDATE asterisk_cdr_rports.contacts SET name = ?, phone_number = ? WHERE id = ?', [editName, editNumber, editId], (err, result) => {
                    if (err) {
                        console.error('Error updating contact:', err);
                        return res.status(500).json({ message: 'Failed to update contact' });
                    }
                    console.log('Contact updated successfully:', result);
                    res.status(200).json({ message: 'Contact updated successfully' });
                });
            });
        } catch (error) {
            console.error('Error in addNewContact:', error);
            res.status(500).json({ message: 'Internal server error' });
        }
    } else if (method === 'DELETE') {
        try {
            db.query('DELETE FROM asterisk_cdr_rports.contacts WHERE id = ?', [delId], (err, result) => {
                if (err) {
                    console.error('Error deleting contact:', err);
                    return res.status(500).json({ message: 'Failed to delete contact' });
                }
                console.log('Contact deleted successfully:', result);
                res.status(200).json({ message: 'Contact deleted successfully' });
            });

        } catch (error) {
            console.error('Error in addNewContact:', error);
            res.status(500).json({ message: 'Internal server error' });
        }
    }

});
module.exports = router;