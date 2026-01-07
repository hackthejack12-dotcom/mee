const express = require('express');
const router = express.Router();
const nodemailer = require('nodemailer');
const twilio = require('twilio');
const User = require('../models/User');

const SMTP_HOST = process.env.SMTP_HOST;
const SMTP_PORT = process.env.SMTP_PORT;
const SMTP_USER = process.env.SMTP_USER;
const SMTP_PASS = process.env.SMTP_PASS;

const TWILIO_SID = process.env.TWILIO_SID;
const TWILIO_TOKEN = process.env.TWILIO_TOKEN;
const TWILIO_FROM = process.env.TWILIO_FROM;

// Simple email send
router.post('/email', async (req,res) => {
  try {
    const { to, subject, text } = req.body;
    if (!to || !subject || !text) return res.status(400).json({ error: 'missing fields' });
    const transporter = nodemailer.createTransport({
      host: SMTP_HOST,
      port: parseInt(SMTP_PORT || 587),
      secure: false,
      auth: { user: SMTP_USER, pass: SMTP_PASS }
    });
    const info = await transporter.sendMail({ from: SMTP_USER, to, subject, text });
    res.json({ ok: true, info });
  } catch(err){ console.error(err); res.status(500).json({ error: 'send error' }); }
});

// Simple SMS send using Twilio
router.post('/sms', async (req,res) => {
  try {
    const { to, body } = req.body;
    if (!to || !body) return res.status(400).json({ error: 'missing fields' });
    if (!TWILIO_SID) return res.status(500).json({ error: 'Twilio not configured' });
    const client = twilio(TWILIO_SID, TWILIO_TOKEN);
    const msg = await client.messages.create({ from: TWILIO_FROM, to, body });
    res.json({ ok: true, sid: msg.sid });
  } catch(err){ console.error(err); res.status(500).json({ error: 'sms error' }); }
});

module.exports = router;