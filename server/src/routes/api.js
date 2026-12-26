const express = require('express');
const { uptimePercent, averageMs, bucketize } = require('../services/uptime');

const HOUR = 60 * 60 * 1000;
const DAY = 24 * HOUR;

function createApiRouter({ services, store, docker, publicMode, now = () => Date.now() }) {
  const router = express.Router();
  const visible = () => (publicMode ? services.filter((s) => s.public) : services);

  router.get('/health', (req, res) => res.json({ ok: true }));

  router.get('/status', async (req, res, next) => {
    try {
      const since = new Date(now() - DAY);
      const containers = publicMode ? null : await docker.listContainers();
      const byName = new Map((containers || []).map((c) => [c.name, c]));
      // Sin datos de Docker (null) no se muestra nada: "missing" solo cuando Docker
      // respondió y el contenedor no está en la lista.
      const containerInfo = (s) => {
        if (!s.container || containers === null) return null;
        return byName.get(s.container) || { name: s.container, state: 'missing' };
      };

      const items = await Promise.all(visible().map(async (s) => {
        const [last, checks] = await Promise.all([store.lastCheck(s.id), store.checksSince(s.id, since)]);
        return {
          id: s.id,
          name: s.name,
          description: s.description,
          url: publicMode ? undefined : s.url,
          status: last ? (last.ok ? 'up' : 'down') : 'unknown',
          lastCheckedAt: last ? last.checkedAt : null,
          lastError: last && !last.ok ? last.error : null,
          responseMs: last ? last.responseMs : null,
          uptime24h: uptimePercent(checks),
          avgMs24h: averageMs(checks),
          container: containerInfo(s),
        };
      }));

      res.json({ generatedAt: new Date(now()).toISOString(), dockerAvailable: containers !== null, services: items });
    } catch (err) {
      next(err);
    }
  });

  router.get('/services/:id/history', async (req, res, next) => {
    try {
      const service = visible().find((s) => s.id === req.params.id);
      if (!service) return res.status(404).json({ message: 'Servicio no encontrado' });

      const hours = Math.min(Math.max(Number.parseInt(req.query.hours, 10) || 24, 1), 24 * 7);
      const to = now();
      const from = to - hours * HOUR;
      const bucketMs = hours <= 24 ? HOUR : 6 * HOUR;
      const checks = await store.checksSince(service.id, new Date(from));
      return res.json({
        id: service.id,
        hours,
        uptime: uptimePercent(checks),
        avgMs: averageMs(checks),
        buckets: bucketize(checks, { from, to, bucketMs }),
      });
    } catch (err) {
      return next(err);
    }
  });

  router.get('/ip', async (req, res, next) => {
    if (publicMode) return res.status(404).json({ message: 'No disponible en modo público' });
    try {
      const history = await store.ipHistory(10);
      return res.json({ current: history[0] || null, history });
    } catch (err) {
      return next(err);
    }
  });

  return router;
}

module.exports = { createApiRouter };
