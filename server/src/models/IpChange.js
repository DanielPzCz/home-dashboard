const mongoose = require('mongoose');

const ipChangeSchema = new mongoose.Schema({
  ip: { type: String, required: true },
  previousIp: { type: String, default: null },
  detectedAt: { type: Date, default: Date.now },
}, { versionKey: false });

ipChangeSchema.index({ detectedAt: -1 });

module.exports = mongoose.model('IpChange', ipChangeSchema);
