const express = require('express');
const router = express.Router();
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const axios = require('axios');
const User = require('../models/User');

const FACE_SERVER_URL = process.env.FACE_SERVER_URL || 'http://localhost:5000';

const JWT_SECRET = process.env.JWT_SECRET || 'replace_me';

// Register: accepts name, email, password, phone, faceImage (base64 string)
// If faceImage is provided, send to face server to compute encoding and store it.
router.post('/register', async (req,res) => {
  try {
    const { name, email, password, phone, faceImage } = req.body;
    if (!email || !password || !name) return res.status(400).json({ error: 'missing fields' });
    const existing = await User.findOne({ email });
    if (existing) return res.status(400).json({ error: 'user exists' });
    const salt = await bcrypt.genSalt(10);
    const hash = await bcrypt.hash(password, salt);
    let faceEncoding = [];
    if (faceImage) {
      // send to face server to encode
      const resp = await axios.post(`${FACE_SERVER_URL}/encode`, { image: faceImage }, { timeout: 10000 });
      if (resp.data && resp.data.encoding) faceEncoding = resp.data.encoding;
    }
    const user = new User({ name, email, phone, passwordHash: hash, faceEncoding });
    await user.save();
    const token = jwt.sign({ id: user._id }, JWT_SECRET, { expiresIn: '7d' });
    res.json({ token, user: { id: user._id, email, name, phone } });
  } catch(err){
    console.error(err);
    res.status(500).json({ error: 'server error' });
  }
});

// Login: email + password
router.post('/login', async (req,res) => {
  try {
    const { email, password } = req.body;
    const user = await User.findOne({ email });
    if (!user) return res.status(400).json({ error: 'invalid credentials' });
    const ok = await bcrypt.compare(password, user.passwordHash);
    if (!ok) return res.status(400).json({ error: 'invalid credentials' });
    const token = jwt.sign({ id: user._id }, JWT_SECRET, { expiresIn: '7d' });
    res.json({ token, user: { id: user._id, email: user.email, name: user.name } });
  } catch(err){
    console.error(err); res.status(500).json({ error: 'server error' });
  }
});

module.exports = router;