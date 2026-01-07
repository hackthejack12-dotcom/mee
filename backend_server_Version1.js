// Simple Express server with auth, attendance, notifications, CSV export, analytics
require('dotenv').config();
const express = require('express');
const mongoose = require('mongoose');
const bodyParser = require('body-parser');
const authRoutes = require('./routes/auth');
const attendanceRoutes = require('./routes/attendance');
const notificationRoutes = require('./routes/notifications');

const app = express();
app.use(bodyParser.json({ limit: '10mb' }));
app.use(bodyParser.urlencoded({ extended: true }));

// Connect Mongo
const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017/attendance';
mongoose.connect(MONGODB_URI, { useNewUrlParser: true, useUnifiedTopology: true })
  .then(()=> console.log('MongoDB connected'))
  .catch(err => console.error('Mongo error', err));

// Routes
app.use('/api/auth', authRoutes);
app.use('/api/attendance', attendanceRoutes);
app.use('/api/notifications', notificationRoutes);

// Simple root
app.get('/', (req, res) => res.json({ ok: true, time: new Date() }));

const PORT = process.env.PORT || 3000;
app.listen(PORT, ()=> console.log(`Backend listening on ${PORT}`));