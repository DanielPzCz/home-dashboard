// Funciones puras: fáciles de probar sin base de datos.

function uptimePercent(checks) {
  if (checks.length === 0) return null;
  const up = checks.filter((c) => c.ok).length;
  return Math.round((up / checks.length) * 10000) / 100;
}

function averageMs(checks) {
  const times = checks.filter((c) => c.ok && typeof c.responseMs === 'number').map((c) => c.responseMs);
  if (times.length === 0) return null;
  return Math.round(times.reduce((a, b) => a + b, 0) / times.length);
}

// Agrupa los chequeos en "cubetas" (por ejemplo, de 1 hora) para dibujar la barra de historial.
function bucketize(checks, { from, to, bucketMs }) {
  const count = Math.ceil((to - from) / bucketMs);
  const buckets = Array.from({ length: count }, (_, i) => ({
    start: new Date(from + i * bucketMs).toISOString(),
    total: 0,
    up: 0,
  }));
  for (const c of checks) {
    const t = new Date(c.checkedAt).getTime();
    if (t < from || t >= to) continue;
    const b = buckets[Math.floor((t - from) / bucketMs)];
    b.total += 1;
    if (c.ok) b.up += 1;
  }
  return buckets.map((b) => ({
    start: b.start,
    total: b.total,
    uptime: b.total === 0 ? null : Math.round((b.up / b.total) * 10000) / 100,
  }));
}

module.exports = { uptimePercent, averageMs, bucketize };
