const express = require('express');
const router = express.Router();
const multer = require('multer');
const path = require('path');
const db = require('../../db'); // Assuming db.js contains your MySQL connection pool setup
const axios = require('axios');
const { API_KEY, FILE_PATH } = require('../../config');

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
router.post('/addAgentForQueue', upload.single('profilePicture'), async (req, res) => {
    const newQueueName = req.body.queue_name;
    const agent = req.body.agent;
    const interfacel = 'PJSIP/' + agent;
    const membername = 'Agent ' + agent;

    // Example of logging received data
    console.log('Received newQueueName:', newQueueName);
    console.log('Received agent:', agent);
    console.log('Generated interface:', interfacel);
    console.log('Generated membername:', membername);

    // SQL query to insert data into the database
    const sqlInsertQueue = "INSERT INTO asterisk.queue_members (queue_name, interface, membername, state_interface, penalty, paused) VALUES (?,?,?,?,?,?);";
    const values = [newQueueName, interfacel, membername, interfacel, 0, 0]; // Example values for the query

    db.query(sqlInsertQueue, values, async (err, result) => {
        if (err) {
            console.error('Error inserting agent into database:', err);
            res.status(500).json({ message: 'Failed to insert agent into database' });
        } else {
            console.log('Agent inserted into database successfully:', result);

            try {
                // Prepare the data to send to the PHP script
                const formData = new URLSearchParams();
                formData.append('queue_name', newQueueName);
                formData.append('agent', agent);
                formData.append('interfacel', interfacel);

                // Send the data to the PHP script
                const phpResponse = await axios.post(`${API_KEY}/amiQueueAddAgent.php`, formData);

                // Check the response from the PHP script
                if (phpResponse.data.status === 'success') {
                    res.status(200).json({ message: 'Agent inserted successfully into database and queue' });
                } else {
                    res.status(500).json({ message: 'Failed to add agent via AMI', details: phpResponse.data });
                }
            } catch (phpError) {
                console.error('Error adding agent via AMI:', phpError);
                res.status(500).json({ message: 'Failed to add agent via AMI', error: phpError.message });
            }
        }
    });
});

module.exports = router;
