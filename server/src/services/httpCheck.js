// Hace una petición a la URL del servicio y mide cuánto tarda.
async function checkUrl(url, { timeoutMs = 5000, fetchImpl = fetch, now = () => performance.now() } = {}) {
  const started = now();
  try {
    const res = await fetchImpl(url, {
      method: 'GET',
      redirect: 'manual',
      signal: AbortSignal.timeout(timeoutMs),
    });
    const responseMs = Math.round(now() - started);
    // 2xx y 3xx cuentan como "arriba": Nextcloud, por ejemplo, redirige al login.
    const ok = res.status >= 200 && res.status < 400;
    return { ok, statusCode: res.status, responseMs, error: ok ? null : `HTTP ${res.status}` };
  } catch (err) {
    const timedOut = err.name === 'TimeoutError' || err.name === 'AbortError';
    return {
      ok: false,
      statusCode: null,
      responseMs: null,
      error: timedOut ? `Sin respuesta en ${timeoutMs} ms` : (err.cause?.code || err.cause?.message || err.message),
    };
  }
}

module.exports = { checkUrl };
