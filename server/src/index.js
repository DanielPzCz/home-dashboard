const mongoose = require('mongoose');
const env = require('./config/env');
const { loadServices } = require('./config/services');
const { createApp } = require('./app');
const { mongoStore } = require('./services/store');
const { createDockerClient } = require('./services/docker');
const { startMonitor } = require('./services/monitor');
const { startIpWatcher } = require('./services/ipWatcher');

async function main() {
  const services = loadServices(env.servicesFile);
  await mongoose.connect(env.mongoUri);
  console.log(`[db] conectado; ${services.length} servicios${env.monitorEnabled ? '' : ' (monitor apagado, solo lectura)'}`);

  const docker = createDockerClient({ host: env.dockerHost, port: env.dockerPort });
  const monitor = env.monitorEnabled ? startMonitor({
    services, store: mongoStore, intervalMs: env.checkIntervalMs, timeoutMs: env.checkTimeoutMs,
  }) : null;
  const ipWatcher = env.publicMode || !env.monitorEnabled ? null : startIpWatcher({
    store: mongoStore, lookupUrl: env.ipLookupUrl, intervalMs: env.ipIntervalMs,
  });

  const app = createApp({
    services, store: mongoStore, docker, publicMode: env.publicMode, corsOrigin: env.corsOrigin, staticDir: env.staticDir,
  });
  const server = app.listen(env.port, () => console.log(`[api] escuchando en :${env.port}`));

  const shutdown = async () => {
    if (monitor) monitor.stop();
    if (ipWatcher) ipWatcher.stop();
    server.close();
    await mongoose.disconnect();
    process.exit(0);
  };
  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);
}

main().catch((err) => {
  console.error('[fatal]', err.message);
  process.exit(1);
});
