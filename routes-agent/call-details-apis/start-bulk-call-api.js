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

router.post('/startBulkCalls', (req, res) => {
  // Call the Python export script, then the dialer script
  exec('python3 /etc/asterisk/bulkCalls/export_contacts_to_csv.py && python3 /etc/asterisk/bulkCalls/generate_calls_from_csv.py', (err, stdout, stderr) => {
    if (err) {
      // console.error(stderr);
      return res.status(500).json({ message: 'Call start failed', error: stderr });
    }

    // console.log(stdout);
    res.json({ message: 'Calls started successfully!' });
  });
});

module.exports = router;
