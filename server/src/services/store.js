const Check = require('../models/Check');
const IpChange = require('../models/IpChange');

// Capa de acceso a datos. Las rutas solo usan estas funciones,
// así que en las pruebas se puede cambiar por un store en memoria.
const mongoStore = {
  saveCheck: (check) => Check.create(check),

  checksSince: (serviceId, since) =>
    Check.find({ serviceId, checkedAt: { $gte: since } }).sort({ checkedAt: 1 }).lean(),

  lastCheck: (serviceId) => Check.findOne({ serviceId }).sort({ checkedAt: -1 }).lean(),

  lastIp: () => IpChange.findOne().sort({ detectedAt: -1 }).lean(),

  saveIpChange: (change) => IpChange.create(change),

  ipHistory: (limit = 10) => IpChange.find().sort({ detectedAt: -1 }).limit(limit).lean(),
};

module.exports = { mongoStore };
