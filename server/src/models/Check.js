const mongoose = require('mongoose');

const THIRTY_DAYS = 60 * 60 * 24 * 30;

const checkSchema = new mongoose.Schema({
  serviceId: { type: String, required: true },
  ok: { type: Boolean, required: true },
  statusCode: { type: Number, default: null },
  responseMs: { type: Number, default: null },
  error: { type: String, default: null },
  checkedAt: { type: Date, default: Date.now },
}, { versionKey: false });

checkSchema.index({ serviceId: 1, checkedAt: -1 });
// MongoDB borra solo los registros con más de 30 días.
checkSchema.index({ checkedAt: 1 }, { expireAfterSeconds: THIRTY_DAYS });

module.exports = mongoose.model('Check', checkSchema);
