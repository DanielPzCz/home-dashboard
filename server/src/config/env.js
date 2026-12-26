require('dotenv').config();

const toInt = (value, fallback) => {
  const n = Number.parseInt(value, 10);
  return Number.isFinite(n) && n > 0 ? n : fallback;
};

module.exports = {
  port: toInt(process.env.PORT, 3001),
  mongoUri: process.env.MONGO_URI || 'mongodb://localhost:27017/home-dashboard',
  servicesFile: process.env.SERVICES_FILE || './services.json',
  checkIntervalMs: toInt(process.env.CHECK_INTERVAL_SECONDS, 60) * 1000,
  checkTimeoutMs: toInt(process.env.CHECK_TIMEOUT_MS, 5000),
  ipIntervalMs: toInt(process.env.IP_INTERVAL_MINUTES, 10) * 60 * 1000,
  ipLookupUrl: process.env.IP_LOOKUP_URL || 'https://api.ipify.org?format=json',
  // Docker: apunta a un docker-socket-proxy de solo lectura, nunca al socket directo.
  dockerHost: process.env.DOCKER_HOST_NAME || '',
  dockerPort: toInt(process.env.DOCKER_PORT, 2375),
  // En modo público se ocultan la IP y los nombres de contenedores.
  publicMode: process.env.PUBLIC_MODE === 'true',
  // Solo una instancia debe hacer los chequeos; la pública solo lee de MongoDB.
  monitorEnabled: process.env.MONITOR_ENABLED !== 'false',
  staticDir: process.env.STATIC_DIR || '',
  corsOrigin: process.env.CORS_ORIGIN || 'http://localhost:5173',
};
