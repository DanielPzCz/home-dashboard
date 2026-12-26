const IPV4 = /^(\d{1,3}\.){3}\d{1,3}$/;
const IPV6 = /^[0-9a-f:]+$/i;

// Mi proveedor de internet cambia la IP pública y MongoDB Atlas solo acepta IPs
// de la lista de acceso. Este watcher guarda cada cambio para avisarme en el dashboard.
async function checkPublicIp({ store, lookupUrl, fetchImpl = fetch }) {
  const res = await fetchImpl(lookupUrl, { signal: AbortSignal.timeout(5000) });
  if (!res.ok) throw new Error(`IP lookup respondió ${res.status}`);
  const { ip } = await res.json();
  if (typeof ip !== 'string' || !(IPV4.test(ip) || IPV6.test(ip))) {
    throw new Error('IP lookup devolvió un valor inválido');
  }
  const last = await store.lastIp();
  if (last && last.ip === ip) return { changed: false, ip };
  await store.saveIpChange({ ip, previousIp: last ? last.ip : null, detectedAt: new Date() });
  return { changed: Boolean(last), ip, previousIp: last ? last.ip : null };
}

function startIpWatcher({ store, lookupUrl, intervalMs, logger = console }) {
  const run = () => checkPublicIp({ store, lookupUrl })
    .then((r) => { if (r.changed) logger.warn(`[ip] cambió: ${r.previousIp} -> ${r.ip}`); })
    .catch((err) => logger.error('[ip]', err.message));
  run();
  const timer = setInterval(run, intervalMs);
  return { stop: () => clearInterval(timer) };
}

module.exports = { checkPublicIp, startIpWatcher };
