const express = require('express');
const router = express.Router();
const mysql = require('mysql');
const { formatDate } = require('../../format-date');
const multer = require('multer');
const path = require('path');
require('dotenv').config();

// Create a MySQL connection pool
const db = require('../../db');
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

router.get('/getAgentLoggingCount', (req, res) => {
    const getInboundCount = `SELECT count(id) as loggedAgentI FROM asterisk_cdr_rports.live_Agent_Log_Inbound WHERE status = '1';`;
    const getOutBoundCount = `SELECT count(id) as loggedAgentO FROM asterisk_cdr_rports.live_Agent_Log_Outbound WHERE status = '1';`;
    const getCommonCount = `SELECT COUNT(*) bothIOCount FROM asterisk_cdr_rports.live_Agent_Log_Inbound I
                            LEFT JOIN asterisk_cdr_rports.live_Agent_Log_Outbound O ON I.extension = O.extension
                            WHERE I.status = 1 AND O.status = 1;`
    var inboundCount = 0;
    var outboundCount = 0;
    var bothCount = 0;
    var loggedAgent = 0;
    // Execute the SQL query
    db.query(getInboundCount, (err, resultA) => {
        if (err) {
            // console.error(err);
            res.status(500).send('Internal Server Error');
            return;
        }
        inboundCount = resultA[0].loggedAgentI;

        db.query(getOutBoundCount, (err, resultB) => {
            if (err) {
                // console.error(err);
                res.status(500).send('Internal Server Error');
                return;
            }
            outboundCount = resultB[0].loggedAgentO;
            db.query(getCommonCount, (err, resultC) => {
                if (err) {
                    // console.error(err);
                    res.status(500).send('Internal Server Error');
                    return;
                }
                bothCount = resultC[0].bothIOCount;
                loggedAgent = (inboundCount + outboundCount) - bothCount;
                console.log('result Inbound = ', loggedAgent, ' ', inboundCount, ' ', bothCount, ' ', outboundCount);
                res.status(200).json({ loggedAgent: loggedAgent });
            })
        })
    });
});

router.get('/getAgentLoggingList', (req, res) => {
    const getAgentsList = `SELECT DISTINCT extension
                                FROM (
                                    SELECT extension
                                    FROM asterisk_cdr_rports.live_Agent_Log_Inbound
                                    WHERE status = 1

                                    UNION

                                    SELECT extension
                                    FROM asterisk_cdr_rports.live_Agent_Log_Outbound
                                    WHERE status = 1
                                ) AS combined;
                                `
    // Execute the SQL query
    db.query(getAgentsList, (err, resultA) => {
        if (err) {
            // console.error(err);
            res.status(500).send('Internal Server Error');
            return;
        }
        const agentList = resultA;
        console.log('result Inbound cc = ', agentList);
        res.status(200).json({ agentList });
    });
});


module.exports = router;