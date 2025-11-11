// const express = require('express');
// const router = express.Router();
// const { verifyToken } = require('../Utills/Jwt'); 
// const db = require('./../../db');

// router.post('/login', (req, res) => {
//     const { username, password } = req.body;

//     const sqlQuery = 'SELECT * FROM users WHERE username = ? AND password = ?';
//     db.query(sqlQuery, [username, password], (err, results) => {
//         if (err) {
//             console.error('Error querying database:', err);
//             res.status(500).json({ message: 'Internal Server Error' });
//             return;
//         } else {
//             console.log(results);
//         }
//         if (results.length === 1) {
//             const user = results[0];
//             const payload = {
//                 id: user.id,
//                 username: user.username,
//                 email: user.email,
//                 role: user.role
//             };

//             jwt.sign(payload, 'dms', { expiresIn: '10h' }, (err, token) => {
//                 if (err) {
//                     console.error('Error creating JWT:', err);
//                     res.status(500).json({ message: 'Internal Server Error' });
//                     return;
//                 }
//                 res.json({ token });
//             });
//         } else {
//             res.status(401).json({ message: 'Invalid username or password' });
//         }
//     });
// });

// module.exports = router;