const axios = require('axios');
const express = require('express');
const jwt = require('jsonwebtoken');
const app = express();
const cors = require('cors');
const mysql = require('mysql');
const bodyParser = require('body-parser');
const multer = require('multer');
const bcrypt = require('bcrypt');
const path = require('path');
const https = require('https');
const router = express.Router();

require('dotenv').config();


const db = mysql.createPool({
    host: process.env.DB_HOST,
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    database: process.env.DB_DATABASE,
});

router.use(cors());

router.use(express.json());

router.use(bodyParser.urlencoded({ extended: true }))

const storage = multer.diskStorage({
    destination: (req, file, cb) => {
        cb(null, 'D:/DMS/Daily task/AstroPrompt/FullProject/server/profileImages');
    },
    filename: (req, file, cb) => {
        // Generate a unique filename using the current timestamp and the original file extension
        const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
        cb(null, file.fieldname + '-' + uniqueSuffix + path.extname(file.originalname));
    }
});

const upload = multer({ storage: storage });

// const axios = require('axios');

const LICENSE_SERVER_URL = 'https://localhost:5000/api/license/validate';

//router.post('/api/login', (req, res) => {
    // const { username, password, license_key, mac, motherboard_id, client_time } = req.body;
    // console.log('Login attempt:', { username, password, license_key });

    // const sqlQuery = 'SELECT * FROM users WHERE username = ?';
    // db.query(sqlQuery, [username], async (err, results) => {
    //     if (err) {
    //         console.error('Error querying database:', err);
    //         return res.status(500).json({ message: 'Internal Server Error' });
    //     }

    //     if (results.length === 1) {
    //         const user = results[0];

    //         // --------------------------
    //         // Plain-text password check
    //         // --------------------------
    //         if (password === user.password) {
    //             try {
    //                 // --------------------------
    //                 // License server call
    //                 // --------------------------
    //                 const agent = new https.Agent({ rejectUnauthorized: false }); // bypass SSL for testing
    //                 const licenseResponse = await axios.post(LICENSE_SERVER_URL, {
    //                     license_key,
    //                     mac,
    //                     motherboard_id,
    //                     client_time
    //                 }, { httpsAgent: agent });

    //                 // --------------------------
    //                 // Both user & license valid
    //                 // --------------------------
    //                 if (licenseResponse.data.valid) {
    //                     const payload = {
    //                         id: user.id,
    //                         username: user.username,
    //                         email: user.email,
    //                         role: user.role
    //                     };
    //                     const token = jwt.sign(payload, 'dms', { expiresIn: '10h' });

    //                     return res.json({
    //                         token,
    //                         license_info: licenseResponse.data
    //                     });

    //                 } else {
    //                     return res.status(403).json({ message: licenseResponse.data.message });
    //                 }

    //             } catch (licenseErr) {
    //                 console.error('License server error:', licenseErr.message);
    //                 return res.status(500).json({ message: 'License server error' });
    //             }

    //         } else {
    //             return res.status(401).json({ message: 'Invalid username or password' });
    //         }

    //     } else {
    //         return res.status(401).json({ message: 'Invalid username or password' });
    //     }
    // });
    //----
//      const { username, password } = req.body;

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




// router.post('/api/login', (req, res) => {
//     const { username, password } = req.body;
//     console.log('Login attempt:', { username, password });

//     // Retrieve user from the database based on the username
//     const sqlQuery = 'SELECT * FROM users WHERE username = ?';
//     db.query(sqlQuery, [username], async (err, results) => {
//         if (err) {
//             console.error('Error querying database:', err);
//             return res.status(500).json({ message: 'Internal Server Error' });
//         }
        
//         // Check if user exists
//         if (results.length === 1) {
//             const user = results[0];
//             try {
//                 // Compare the hashed password with the provided password
//                 const match = await bcrypt.compare(password, user.password);
//                 if (match) {
//                     // Passwords match, generate JWT token
//                     const payload = {
//                         id: user.id,
//                         username: user.username,
//                         email: user.email,
//                         role: user.role
//                     };
//                     jwt.sign(payload, 'dms', { expiresIn: '10h' }, (err, token) => {
//                         if (err) {
//                             console.error('Error creating JWT:', err);
//                             return res.status(500).json({ message: 'Internal Server Error' });
//                         }
//                         return res.json({ token });
//                     });
//                 } else {
//                     // Passwords do not match
//                     return res.status(401).json({ message: 'Invalid username or password' });
//                 }
//             } catch (error) {
//                 console.error('Error comparing passwords:', error);
//                 return res.status(500).json({ message: 'Internal Server Error' });
//             }
//         } else {
//             // User not found
//             return res.status(401).json({ message: 'Invalid username or password' });
//         }
//     });
// });



// router.post('/api/post', verifyToken, (req, res) => {
//     jwt.verify(req.token, 'dms', (err, authData) => {
//         if (err) {
//             res.sendStatus(403);
//         } else {
//             res.json({
//                 message: "blog posteed!!!!",
//                 authData: authData
//             })
//         }
//     })
// })

// function verifyToken(req, res, next) {
//     const beareHeader = req.headers['authorization'];
//     if (typeof beareHeader !== 'undefined') {
//         const bearer = beareHeader.split(' ');
//         const bearerToken = bearer[1];
//         req.token = bearerToken;
//         next();
//     }
//     else {
//         res.sendStatus(403);
//     }
// }

// get main chart data 
router.get('/api/getMainChart', (req, res) => {
    const sqlMainChartGet = `
        SELECT DATE(calldate) AS call_date, COUNT(DISTINCT uniqueid) AS call_count 
        FROM cdr 
        WHERE calldate >= '2024-01-25' AND calldate <= DATE_ADD(CURDATE(), INTERVAL 1 DAY) 
        GROUP BY DATE(calldate);
    `;

    db.query(sqlMainChartGet, (err, result) => {
        if (err) {
            console.error(err);
            res.status(500).send('Internal Server Error');
            return;
        }

        // Modify each result object to remove the time part from the call_date field
        result.forEach(row => {
            // Format the call_date to match 'YYYY-MM-DD'
            row.call_date = formatDate(row.call_date);
        });

        res.send(result);
        // console.log(result);
    });
});

// Function to format date as 'YYYY-MM-DD'
function formatDate(dateString) {
    const dateObj = new Date(dateString);
    const year = dateObj.getFullYear();
    const month = dateObj.getMonth() + 1; // Month is zero-based
    const day = dateObj.getDate();
    return `${year}-${month < 10 ? '0' : ''}${month}-${day < 10 ? '0' : ''}${day}`;
}

// get extensions data
router.get('/api/extensions', (req, res) => {
    const sqlGetExtensions = `SELECT * FROM users WHERE role = 'agent';`

    // Execute the SQL query
    db.query(sqlGetExtensions, (err, result) => {
        if (err) {
            console.error(err);
            res.status(500).send('Internal Server Error');
            return;
        }
        // console.log(result);
        res.status(200).json(result);
    });
});





router.use('/server/profileImages', express.static(path.join(__dirname, 'profileImages')));



router.get('/api/getEditExtensions/:itemId', (req, res) => {
    const sqlGetEditExtensions = `SELECT * FROM users WHERE id=?;`
    const itemId = req.params.itemId
    // Execute the SQL query
    db.query(sqlGetEditExtensions, itemId, (err, result) => {
        if (err) {
            console.error(err);
            res.status(500).send('Internal Server Error');
            return;
        }
        // console.log(result);
        res.status(200).json(result);
    });
});

router.get('/api/extensionsImage', (req, res) => {
    const sqlGetExtensionsImage = `SELECT profile_picture FROM users WHERE role = 'agent';`

    // Execute the SQL query
    db.query(sqlGetExtensionsImage, (err, result) => {
        if (err) {
            console.error(err);
            res.status(500).send('Internal Server Error');
            return;
        }
        // console.log(result);
        res.status(200).json(result);
    });
});

// const login=require('./routes-report/LoginApi');
const getApi = require('./routes-report/AgentApi');
const getLastTenDaysDataApi = require('./routes-report/CdrApi');
const getServiceLevelApi=require('./routes-report/ServiceLevelApi');
const getGraphDataApi=require('./routes-report/GraphApi');
const getAgentServiceLevelApi=require('./routes-report/AgentServiceLevelApi');
const getAvgTalkTimeApi=require('./routes-report/AvgTalkTimeApi');
const getAvgWaitTimeApi=require('./routes-report/AvgWaitTime');
const getDistributionApi=require('./routes-report/DistributionApi');
const getAbandonedApi=require('./routes-report/AbandonedApi');
const getAgentpageApi=require('./routes-report/AgentPageApi');
const getIVRApi=require('./routes-report/IvrApi');//getCallbackApi
const getCallbackApi=require('./routes-report/CallbackApi');
const getVoicemailApi=require('./routes-report/VoicemailApi');  //getcdroutbound
const getcdroutboundApi=require('./routes-report/CdroutboundApi'); 
const getdistributionoutboundApi=require('./routes-report/OutboundDistributionApi'); 
const getabandonedoutboundApi=require('./routes-report/AbandonedOutgoinApi'); 
const getabandonedoutboundcallcountApi=require('./routes-report/getAbandonedCount'); 
const getTotaloutboundApi=require('./routes-report/getTotOutboundcountApi');
const getAvgTalktimeOutboundApi=require('./routes-report/AvgTalkOutboundApi');//getAgentApi
const getAgentApi=require('./routes-report/AgentOutboundApi');
const getMissedCall = require('./routes-report/MissedCallApi');
const login = require('./routes-report/LoginApi/login-api');


// Using API routes
// router.use('/api/login', login);
router.use('/api/get', getApi);
router.use('/api', login);
router.use('/api/getLastTenDaysData', getLastTenDaysDataApi);
router.use('/api/getServiceLevelData', getServiceLevelApi);
router.use('/api/getGraphData', getGraphDataApi);
router.use('/api/getAgentServiceLevelData', getAgentServiceLevelApi);
router.use('/api/getAvgTalkTimeApi', getAvgTalkTimeApi);
router.use('/api/getAvgWaitTimeApi', getAvgWaitTimeApi);//getDistributionApi
router.use('/api/getDistributionApi', getDistributionApi);
router.use('/api/getAbandonedApi',getAbandonedApi);  //getIVRApi
router.use('/api/getIVRApi',getIVRApi);
router.use('/api/getCallbackApi',getCallbackApi);//getVoicemailApi
router.use('/api/getVoicemailApi',getVoicemailApi);
router.use('/api/getcdroutboundApi',getcdroutboundApi);//getabandonedoutboundApi
router.use('/api/getdistributionoutboundApi',getdistributionoutboundApi);
router.use('/api/getabandonedoutboundApi',getabandonedoutboundApi);//getTotaloutboundApi
router.use('/api/getabandonedoutboundcallcountApi',getabandonedoutboundcallcountApi);
router.use('/api/getTotaloutboundApi',getTotaloutboundApi);//getAvgTalktimeOutboundApi
router.use('/api/getAvgTalktimeOutboundApi',getAvgTalktimeOutboundApi);
router.use('/api/getAgentApi',getAgentApi);
router.use('/api/getMissedCall', getMissedCall);
router.use('/api/getAgentpageApi', getAgentpageApi);

module.exports = router;
