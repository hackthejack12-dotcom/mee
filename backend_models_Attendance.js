const mongoose = require('mongoose');

const AttendanceSchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  method: { type: String, enum: ['qr','face'], required: true },
  timestamp: { type: Date, default: Date.now },
  meta: { type: Object } // IP, location, extra info
});

module.exports = mongoose.model('Attendance', AttendanceSchema);