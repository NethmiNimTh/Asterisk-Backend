const express = require('express');
const router = express.Router();
const mysql = require('mysql');
const { formatDate } = require('../../format-date');
require('dotenv').config();

// Create a MySQL connection pool
const db = require('../../db');


// get extensions data
router.get('/getSipDnis', (req, res) => {

    const getSipDnis = `
     select * from asterisk_cdr_rports.sip_dnis;
    `
    const getCampaignConfig = `select * from asterisk.campaign_config;`

    const getOutGoingDnis = `select from_user from asterisk.ps_endpoints where id = 'gw-outgoing'; `
    // Execute the SQL query
    db.query(getSipDnis, (err, result) => {
        if (err) {
            console.error(err);
            res.status(500).send('Internal Server Error');
            return;
        }
        try {
            db.query(getCampaignConfig, (err2, result2) => {
                if (err2) {
                    console.error(err2);
                    res.status(500).send('Internal Server Error');
                    return;
                }
                try {
                    db.query(getOutGoingDnis, (err3, result3) => {
                        if (err3) {
                            console.error(err3);
                            res.status(500).send('Internal Server Error');
                            return;
                        }
                        console.log(result3, result2, result)
                        res.status(200).json({
                            sipDnis: result,
                            campaignConfig: result2,
                            outgoingDnis: result3.length > 0 ? result3[0].from_user : null
                        });
                    });
                } catch (error) {
                    console.error('Error processing outgoing DNIS data:', error);
                    res.status(500).send('Internal Server Error');
                    return;
                }
            });
        } catch (error) {
            console.error('Error processing data:', error);
            res.status(500).send('Internal Server Error');
            return;
        }
    });
});


module.exports = router;