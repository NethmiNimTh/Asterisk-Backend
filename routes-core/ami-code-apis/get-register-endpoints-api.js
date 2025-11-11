const express = require('express');
const router = express.Router();
const { runAmiCommand } = require('./ami');

router.get('/getPjsipContacts', async (req, res) => {
  try {
    const text = await runAmiCommand('pjsip show contacts');
    // console.log('RAW AMI TEXT:\n', text);

    // Match all contact AORs (first column)
    const contactRegex = /^\s*Contact:\s+(\S+)/gm;
    const contacts = [];
    let match;

    while ((match = contactRegex.exec(text)) !== null) {
      contacts.push(match[1]);
    }

    // Filter out "<Aor" and "registrar"
    const filteredContacts = contacts.filter(
      c => c !== '<Aor' && c !== 'registrar'
    );

    // 🧠 Keep only numeric contacts (e.g. 6001, 7002, etc.)
    const numericContacts = filteredContacts.filter(c => {
      const id = c.split('/')[0];
      return /^\d+$/.test(id);
    });

    // 🧮 Count
    const readyAgentsCount = numericContacts.length;

    const data = {
      TotalContacts: filteredContacts.length,
      ReadyAgents: readyAgentsCount,           // ✅ only numeric ones
      NotReadyAgent: filteredContacts.length - readyAgentsCount,
      RegisteredContacts: numericContacts
        .map(c => c.split('/')[0])
        .join('|')
    };

    // console.log('AMI Contacts:', data);
    res.json(data);
  } catch (err) {
    console.error('❌ AMI error:', err);
    res.status(500).json({ error: 'AMI error', details: err.message || err });
  }
});

module.exports = router;
