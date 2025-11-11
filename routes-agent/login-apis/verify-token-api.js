const express = require('express');
const router = express.Router();
const jwt = require('jsonwebtoken');
const db = require('./../../db');
const e = require('express');

router.get('/verifyToken/:extension', (req, res) => {
    const token = req.headers.authorization?.split(' ')[1];
    const extension = req.params.extension;

    // console.log('verifying token for extension:', extension);
    // console.log('token:', token);
    if (!token) {
        return res.status(401).json({ message: 'No token provided' });
    }

    const checkTokenQuery = 'SELECT token FROM asterisk_cdr_rports.active_sessions WHERE user_id = ?';
    db.query(checkTokenQuery, [extension], (err, results) => {
        if (err) {
            console.error('Database error:', err);
            return res.status(500).json({ valid:false, message: 'Internal server error' });
        }
        if (results.length === 0) {
            console.log('Invalid extension', token);
            return res.status(401).json({ valid:false, message: 'Invalid extension' });
        }else if(results.length > 0){
            const dbToken = results[0].token;
            if (dbToken !== token) {
                console.log('Token does not match');
                return res.status(201).json({ valid:false, message: 'Token does not match' });
            }else if(dbToken === token){
                // console.log('Token is valid and matches the database record');
                return res.status(200).json({ valid:true, message: 'Token is valid' });
            }
        }
    });
});

module.exports = router;
