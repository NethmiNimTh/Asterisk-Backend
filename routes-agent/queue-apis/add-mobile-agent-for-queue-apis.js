const express = require('express');
const router = express.Router();
const multer = require('multer');
const path = require('path');
const db = require('../../db'); // Assuming db.js contains your MySQL connection pool setup
const { FILE_PATH } = require('../../config');

// Multer storage configuration
const storage = multer.diskStorage({
    destination: (req, file, cb) => {
        cb(null, `${FILE_PATH}`); // Adjust the destination folder path as needed
    },
    filename: (req, file, cb) => {
        const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
        cb(null, file.fieldname + '-' + uniqueSuffix + path.extname(file.originalname));
    }
});

const upload = multer({ storage: storage });

// POST endpoint for adding an agent to a queue
router.post('/addMobileAgentForQueue', upload.single('profilePicture'), (req, res) => {
    const newQueueName = req.body.queue_name;
    const agent = req.body.agent;
    const mobileNumber = req.body.mobileNumber;
    const interface = 'Local/' + mobileNumber + '@software_agent/n'; //   Local/0773451602@software_agent/n
    const membername = 'Agent ' + mobileNumber; 

    // Example of logging received data
    console.log('Received newQueueName:', newQueueName);
    console.log('Received agent:', agent);
    console.log('Generated interface:', interface);
    console.log('Generated membername:', membername);

    // SQL query to insert data into the database
    const sqlInsertQueue = "INSERT INTO asterisk.queue_members (queue_name, interface, membername, state_interface, penalty, paused) VALUES (?,?,?,?,?,?);";
    const values = [newQueueName, interface, membername, interface, 0, 0]; // Example values for the query

    db.query(sqlInsertQueue, values, (err, result) => {
        if (err) {
            console.error('Error inserting agent:', err);
            res.status(500).json({ message: 'Failed to insert agent' });
        } else {
            // console.log('Agent inserted successfully:', result);
            res.status(200).json({ message: 'Agent inserted successfully' });
        }
    });
});

module.exports = router;
