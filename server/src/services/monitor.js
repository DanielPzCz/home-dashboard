const { checkUrl } = require('./httpCheck');

// Revisa todos los servicios cada cierto tiempo y guarda el resultado.
function startMonitor({ services, store, intervalMs, timeoutMs, check = checkUrl, logger = console }) {
  let running = false;

  async function runOnce() {
    if (running) return; // evita que dos rondas se encimen si una tarda mucho
    running = true;
    try {
      await Promise.all(services.map(async (service) => {
        const result = await check(service.url, { timeoutMs });
        await store.saveCheck({ serviceId: service.id, ...result, checkedAt: new Date() });
        if (!result.ok) logger.warn(`[monitor] ${service.name} caído: ${result.error}`);
      }));
    } catch (err) {
      logger.error('[monitor] error guardando chequeos:', err.message);
    } finally {
      running = false;
    }
  }

  runOnce();
  const timer = setInterval(runOnce, intervalMs);
  return { runOnce, stop: () => clearInterval(timer) };
}

module.exports = { startMonitor };
