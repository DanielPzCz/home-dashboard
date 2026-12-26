// Store en memoria con la misma interfaz que mongoStore.
function createFakeStore() {
  const checks = [];
  const ips = [];
  return {
    checks,
    ips,
    saveCheck: async (c) => { checks.push(c); return c; },
    checksSince: async (id, since) => checks
      .filter((c) => c.serviceId === id && new Date(c.checkedAt) >= since)
      .sort((a, b) => new Date(a.checkedAt) - new Date(b.checkedAt)),
    lastCheck: async (id) => checks
      .filter((c) => c.serviceId === id)
      .sort((a, b) => new Date(b.checkedAt) - new Date(a.checkedAt))[0] || null,
    lastIp: async () => ips[ips.length - 1] || null,
    saveIpChange: async (c) => { ips.push(c); return c; },
    ipHistory: async (limit) => [...ips].reverse().slice(0, limit),
  };
}
module.exports = { createFakeStore };
