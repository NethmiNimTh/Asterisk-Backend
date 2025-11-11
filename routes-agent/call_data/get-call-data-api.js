const express = require('express');
const router = express.Router();
const mysql = require('mysql');
const { formatDate } = require('../../format-date');
const multer = require('multer');
const path = require('path');
require('dotenv').config();

// Create a MySQL connection pool
const db = require('../../db');
const { log } = require('console');
const { FILE_PATH } = require('../../config');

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

router.get('/getLiveCustomerData/:outgoingNumber', (req, res) => {
  let outgoingNumber = req.params.outgoingNumber;

  if (!outgoingNumber) {
    // console.error('No outgoingNumber provided');
    return res.status(400).json({ error: 'Outgoing number is required' });
  }

//   console.log('search query (raw):', outgoingNumber);

  // Keep only digits
  outgoingNumber = outgoingNumber.replace(/\D/g, '');

  if (outgoingNumber.length < 9) {
    return res.status(400).json({ error: 'Invalid phone number' });
  }

  // Get last 9 digits
  const number = outgoingNumber.slice(-9);
//   console.log(' outgoing normalized number:', number);

  const getCallData = `
    SELECT * 
    FROM asterisk_cdr_rports.call_data 
    WHERE phone_number LIKE ?;
  `;

  db.query(getCallData, [`%${number}%`], (err, result) => {
    if (err) {
    //   console.error('DB error:', err);
      return res.status(500).send('Internal Server Error');
    }
    res.status(200).json(result);
  });
});

router.get('/getLiveCustomerData/:incomingCallNumber', (req, res) => {
  let incomingCallNumber = req.params.incomingCallNumber;

  if (!incomingCallNumber) {
    // console.error('No incomingCallNumber provided');
    return res.status(400).json({ error: 'incoming Call number is required' });
  }

//   console.log('search query (raw):', incomingCallNumber);

  // Keep only digits
  incomingCallNumber = incomingCallNumber.replace(/\D/g, '');

  if (incomingCallNumber.length < 9) {
    return res.status(400).json({ error: 'Invalid phone number' });
  }

  // Get last 9 digits
  const number = incomingCallNumber.slice(-9);
//   console.log('normalized number:', number);

  const getCallData = `
    SELECT * 
    FROM asterisk_cdr_rports.call_data 
    WHERE phone_number LIKE ?;
  `;

  db.query(getCallData, [`%${number}%`], (err, result) => {
    if (err) {
    //   console.error('DB error:', err);
      return res.status(500).send('Internal Server Error');
    }
    res.status(200).json(result);
  });
});

module.exports = router;