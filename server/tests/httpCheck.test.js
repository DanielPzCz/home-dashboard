const { checkUrl } = require("../src/services/httpCheck");

const fakeNow = () => {
  let t = 0;
  return () => (t += 120);
};

describe("checkUrl", () => {
  test("2xx y 3xx cuentan como arriba", async () => {
    for (const status of [200, 302]) {
      const r = await checkUrl("http://x", {
        fetchImpl: async () => ({ status }),
        now: fakeNow(),
      });
      expect(r).toMatchObject({
        ok: true,
        statusCode: status,
        responseMs: 120,
        error: null,
      });
    }
  });

  test("5xx cuenta como caído", async () => {
    const r = await checkUrl("http://x", {
      fetchImpl: async () => ({ status: 502 }),
      now: fakeNow(),
    });
    expect(r).toMatchObject({ ok: false, statusCode: 502, error: "HTTP 502" });
  });

  test("399 cuenta como arriba", async () => {
    const r = await checkUrl("http://x", {
      fetchImpl: async () => ({ status: 399 }),
      now: fakeNow(),
    });
    expect(r).toMatchObject({ ok: true, statusCode: 399, error: null });
  });

  test("400 cuenta como caído", async () => {
    const r = await checkUrl("http://x", {
      fetchImpl: async () => ({ status: 400 }),
      now: fakeNow(),
    });
    expect(r).toMatchObject({ ok: false, statusCode: 400, error: "HTTP 400" });
  });

  test("timeout da un mensaje claro", async () => {
    const err = Object.assign(new Error("t"), { name: "TimeoutError" });
    const r = await checkUrl("http://x", {
      timeoutMs: 5000,
      fetchImpl: async () => {
        throw err;
      },
    });
    expect(r).toMatchObject({ ok: false, error: "Sin respuesta en 5000 ms" });
  });

  test("error de red usa el código del sistema", async () => {
    const err = Object.assign(new Error("fetch failed"), {
      cause: { code: "ECONNREFUSED" },
    });
    const r = await checkUrl("http://x", {
      fetchImpl: async () => {
        throw err;
      },
    });
    expect(r.error).toBe("ECONNREFUSED");
  });
});
