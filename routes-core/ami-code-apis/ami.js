// ami.js
const AsteriskManager = require('asterisk-manager');

const AMI_PORT = 5038;
const AMI_HOST = process.env.AMI_HOST || '127.0.0.1';
const AMI_USER = process.env.AMI_USER || 'admin';
const AMI_PASS = process.env.AMI_PASS || 'abc123';
const AMI_EVENT = false;

// Create AMI connection once
const ami = new AsteriskManager(AMI_PORT, AMI_HOST, AMI_USER, AMI_PASS, AMI_EVENT);

// Optional debugging
ami.on('managerevent', evt => {
    // console.log('AMI EVENT', evt);
});
ami.on('error', err => console.error('AMI error', err));

ami.on('connect', () => console.log('✅ Connected to Asterisk AMI at', AMI_HOST));
ami.on('error', (err) => console.error('❌ AMI error', err));

/**
 * Helper to run a CLI command on Asterisk through AMI
 * @param {string} command CLI command like 'queue show', 'pjsip show endpoints', etc.
 * @returns {Promise<string>} raw response text
 */
function runAmiCommand(command) {
    return new Promise((resolve, reject) => {
        ami.action({ action: 'Command', command }, (err, res) => {
            if (err) return reject(err);

            // log for debug
            // console.log('AMI RAW RESPONSE:', res);

            // Some Asterisk versions return 'output' (array), some 'data', some 'response'
            if (res.output && Array.isArray(res.output)) {
                resolve(res.output.join('\n'));
            } else if (res.data) {
                resolve(res.data);
            } else if (res.response) {
                resolve(res.response);
            } else {
                resolve(JSON.stringify(res));
            }
        });
    });
}


module.exports = {
    ami,
    runAmiCommand
};
