const express = require('express');
const fs = require('fs');
const cors = require('cors');
const { exec } = require('child_process');
const router = express.Router();

const confFilePath = '/etc/asterisk/extensions.conf';  // ✅ Update path if needed

// Enable CORS
router.use(cors({
    origin: '*',
    credentials: true,
    methods: ['GET', 'POST', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization', 'X-Requested-With']
}));

// Handle preflight OPTIONS requests
router.options('*', (req, res) => {
    res.sendStatus(200);
});

// ✅ GET — Read the extensions.conf file
router.get('/getUpdateIVR', (req, res) => {
    fs.readFile(confFilePath, 'utf8', (err, data) => {
        if (err) {
            console.error('❌ Failed to read configuration file:', err);
            return res.status(500).json({ success: false, message: 'Failed to read configuration file' });
        }
        res.json({ confContent: data });
    });
});

// POST — Update the extensions.conf file and reload dialplan
router.post('/updateUpdateIVR', express.json(), (req, res) => {
    const newContent = req.body.content;
    console.log('📥 Received IVR content:', newContent);

    if (typeof newContent !== 'string') {
        return res.status(400).json({ success: false, message: 'Invalid configuration content' });
    }

    fs.writeFile(confFilePath, newContent, 'utf8', (err) => {
        if (err) {
            console.error('❌ Failed to update configuration file:', err);
            return res.status(500).json({ success: false, message: 'Failed to update configuration file' });
        }

        // ✅ Reload Asterisk dialplan
        exec('asterisk -rx "dialplan reload"', (error, stdout, stderr) => {
            if (error) {
                console.error('❌ Dialplan reload failed:', error);
                return res.status(500).json({ success: false, message: 'Configuration updated, but failed to reload dialplan' });
            }
            console.log('✅ Dialplan reloaded successfully:', stdout);
            res.json({ success: true, message: 'Configuration file updated successfully' });
        });
    });
});

module.exports = router;
