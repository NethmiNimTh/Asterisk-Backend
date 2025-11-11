const express = require('express');
const router = express.Router();
const mysql = require('mysql');
const { formatDate } = require('../../format-date');
const multer = require('multer');
const path = require('path');
require('dotenv').config();
const axios = require('axios');

// Create a MySQL connection pool
const db = require('../../db');
const { API_KEY, FILE_PATH } = require('../../config');

const storage = multer.diskStorage({
    destination: (req, file, cb) => {
        cb(null, `${FILE_PATH}`);
    },
    filename: (req, file, cb) => {
        // Generate a unique filename using the current timestamp and the original file extension
        const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
        cb(null, file.fieldname + '-' + uniqueSuffix + path.extname(file.originalname));
    }
});

const upload = multer({ storage: storage });

// get extensions data
router.delete('/deleteQueueAgent/:uniqueid', (req, res) => {
    const uniqueid = req.params.uniqueid;

    const sqlGetAgentData = "SELECT * FROM asterisk.queue_members WHERE uniqueid = ?;";
    db.query(sqlGetAgentData, uniqueid, async (err, result) => {
        if (err) {
            console.error('Error retrieving agent data:', err);
            return res.status(500).json({ message: 'Failed to retrieve agent data' });
        } else if (result.length === 0) {
            return res.status(404).json({ message: 'Agent not found' });
        }

        const agentData = result[0];
        const queueName = agentData.queue_name;
        const interfaceName = agentData.interface;
        const membername = agentData.membername;

        const agent = membername.split(' ')[1];

        console.log('Data is ', queueName, ' ', membername, ' ', interfaceName, ' ', agent);

        const sqlDeleteQueueAgent = "DELETE FROM asterisk.queue_members WHERE uniqueid = ?;";
        db.query(sqlDeleteQueueAgent, uniqueid, async (err, result) => {
            if (err) {
                console.error('Error deleting agent from database:', err);
                return res.status(500).json({ message: 'Failed to delete item' });
            }

            console.log('Agent deleted from database successfully:', result);

            try {
                // Send data to the PHP script to remove the agent from the queue in queues.conf
                const formData = new URLSearchParams();
                formData.append('queue_name', queueName);
                formData.append('agent', agent);
                formData.append('interfacel', interfaceName);

                // Update this URL to the actual path where the PHP script is hosted
                const phpResponse = await axios.post(`${API_KEY}/amiQueueRemoveAgent.php`, formData);

                // Log the response from the PHP script
                console.log('PHP Response:', phpResponse.data);
                
                // Check the response from the PHP script
                if (phpResponse.data.status === 'success') {
                    console.log('hello ');
                    return res.status(200).json({ message: 'Agent removed successfully from database and queue' });
                } else {
                    return res.status(500).json({ message: 'Failed to remove agent via AMI', details: phpResponse.data });
                }
            } catch (phpError) {
                console.error('Error removing agent via AMI:', phpError);
                return res.status(500).json({ message: 'Failed to remove agent via AMI', error: phpError.message });
            }
        });
    });
});


module.exports = router;