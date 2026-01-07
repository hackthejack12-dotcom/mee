const express = require('express');
const router = express.Router();
const jwt = require('jsonwebtoken');
const QRCode = require('qrcode');
const axios = require('axios');
const User = require('../models/User');
const Attendance = require('../models/Attendance');
const csvWriter = require('csv-writer').createObjectCsvStringifier;

const JWT_SECRET = process.env.JWT_SECRET || 'replace_me';
const FACE_SERVER_URL = process.env.FACE_SERVER_URL || 'http://localhost:5000';

// Middleware: optional auth from Bearer token
async function authMiddleware(req,res,next){
  const auth = req.headers.authorization;
  if (!auth) return next();
  const parts = auth.split(' ');
  if (parts[0] !== 'Bearer') return next();
  try {
    const payload = jwt.verify(parts[1], JWT_SECRET);
    req.userId = payload.id;
  } catch(e){}
  return next();
}

router.use(authMiddleware);

// Generate QR token for a user (signed JWT with short expiry)
router.post('/generate-qr', async (req,res) => {
  try {
    const { userId, ttlSeconds = 60 } = req.body; // TTL short to prevent reuse
    if (!userId) return res.status(400).json({ error: 'userId required' });
    const token = jwt.sign({ userId }, JWT_SECRET, { expiresIn: ttlSeconds });
    const url = `attendance://check?token=${token}`; // example URI, front-end can just use token
    const dataUrl = await QRCode.toDataURL(url);
    res.json({ token, qrDataUrl: dataUrl });
  } catch(err){ console.error(err); res.status(500).json({ error: 'server error' }); }
});

// Check attendance using QR token
router.post('/check-qr', async (req,res) => {
  try {
    const { token } = req.body;
    if (!token) return res.status(400).json({ error: 'token required' });
    let payload;
    try {
      payload = jwt.verify(token, JWT_SECRET);
    } catch(e) { return res.status(400).json({ error: 'invalid or expired token' }); }
    const user = await User.findById(payload.userId);
    if (!user) return res.status(404).json({ error: 'user not found' });
    const attendance = new Attendance({ user: user._id, method: 'qr', meta: { ip: req.ip } });
    await attendance.save();
    // note: notifications can be triggered here or by a queue
    res.json({ ok: true, attendanceId: attendance._id });
  } catch(err){ console.error(err); res.status(500).json({ error: 'server error' }); }
});

// Face-based check: frontend captures person image and sends for matching
router.post('/check-face', async (req,res) => {
  try {
    const { image } = req.body; // base64 image
    if (!image) return res.status(400).json({ error: 'image required' });
    // send image to face server to match against all known encodings
    const resp = await axios.post(`${FACE_SERVER_URL}/match`, { image }, { timeout: 10000 });
    if (!resp.data || !resp.data.matched) return res.status(400).json({ error: 'no match' });
    const userId = resp.data.userId;
    const user = await User.findById(userId);
    if (!user) return res.status(404).json({ error: 'user not found' });
    const attendance = new Attendance({ user: user._id, method: 'face', meta: { ip: req.ip } });
    await attendance.save();
    res.json({ ok: true, attendanceId: attendance._id, user: { id: user._id, name: user.name } });
  } catch(err){ console.error(err); res.status(500).json({ error: 'server error' }); }
});

// Export attendance CSV (simple)
router.get('/export', async (req,res) => {
  try {
    const records = await Attendance.find().populate('user').sort({ timestamp: -1 }).limit(10000).exec();
    const csv = csvWriter({
      header: [
        {id:'timestamp', title:'timestamp'},
        {id:'user', title:'user'},
        {id:'email', title:'email'},
        {id:'method', title:'method'}
      ]
    });
    const rows = records.map(r => ({
      timestamp: r.timestamp.toISOString(),
      user: r.user.name,
      email: r.user.email,
      method: r.method
    }));
    res.setHeader('Content-disposition', 'attachment; filename=attendance.csv');
    res.setHeader('Content-Type', 'text/csv');
    res.send(csv.getHeaderString() + csv.stringifyRecords(rows));
  } catch(err){ console.error(err); res.status(500).json({ error: 'server error' }); }
});

// Simple analytics: counts per day for last 7 days
router.get('/analytics/daily', async (req,res) => {
  try {
    const days = 7;
    const now = new Date();
    const start = new Date(now.getFullYear(), now.getMonth(), now.getDate() - (days-1));
    const pipeline = [
      { $match: { timestamp: { $gte: start } } },
      { $project: { day: { $dateToString: { format: "%Y-%m-%d", date: "$timestamp" } } } },
      { $group: { _id: "$day", count: { $sum: 1 } } },
      { $sort: { _id: 1 } }
    ];
    const result = await Attendance.aggregate(pipeline);
    res.json({ data: result });
  } catch(err){ console.error(err); res.status(500).json({ error: 'server error' }); }
});

module.exports = router;