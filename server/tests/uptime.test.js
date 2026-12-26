const { uptimePercent, averageMs, bucketize } = require('../src/services/uptime');

describe('uptime', () => {
  test('sin chequeos devuelve null', () => {
    expect(uptimePercent([])).toBeNull();
    expect(averageMs([])).toBeNull();
  });

  test('calcula porcentaje con dos decimales', () => {
    const checks = [{ ok: true }, { ok: true }, { ok: false }];
    expect(uptimePercent(checks)).toBe(66.67);
  });

  test('el promedio ignora los chequeos caídos', () => {
    const checks = [{ ok: true, responseMs: 100 }, { ok: true, responseMs: 300 }, { ok: false, responseMs: null }];
    expect(averageMs(checks)).toBe(200);
  });

  test('agrupa por hora y deja huecos en null', () => {
    const from = Date.UTC(2026, 11, 20, 0);
    const HOUR = 3600000;
    const checks = [
      { ok: true, checkedAt: new Date(from + 10) },
      { ok: false, checkedAt: new Date(from + 20) },
      { ok: true, checkedAt: new Date(from + 2 * HOUR + 5) },
    ];
    const buckets = bucketize(checks, { from, to: from + 3 * HOUR, bucketMs: HOUR });
    expect(buckets.map((b) => b.uptime)).toEqual([50, null, 100]);
  });
});
