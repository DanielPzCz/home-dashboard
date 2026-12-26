const { checkPublicIp } = require('../src/services/ipWatcher');
const { createFakeStore } = require('./fakeStore');

const respond = (ip) => async () => ({ ok: true, json: async () => ({ ip }) });

describe('checkPublicIp', () => {
  test('la primera IP se guarda pero no cuenta como cambio', async () => {
    const store = createFakeStore();
    const r = await checkPublicIp({ store, lookupUrl: 'x', fetchImpl: respond('201.1.1.1') });
    expect(r.changed).toBe(false);
    expect(store.ips).toHaveLength(1);
  });

  test('detecta un cambio de IP', async () => {
    const store = createFakeStore();
    await checkPublicIp({ store, lookupUrl: 'x', fetchImpl: respond('201.1.1.1') });
    const r = await checkPublicIp({ store, lookupUrl: 'x', fetchImpl: respond('189.2.2.2') });
    expect(r).toEqual({ changed: true, ip: '189.2.2.2', previousIp: '201.1.1.1' });
  });

  test('misma IP no guarda nada nuevo', async () => {
    const store = createFakeStore();
    await checkPublicIp({ store, lookupUrl: 'x', fetchImpl: respond('201.1.1.1') });
    await checkPublicIp({ store, lookupUrl: 'x', fetchImpl: respond('201.1.1.1') });
    expect(store.ips).toHaveLength(1);
  });

  test('rechaza respuestas que no son IP', async () => {
    const store = createFakeStore();
    await expect(checkPublicIp({ store, lookupUrl: 'x', fetchImpl: respond('<script>') }))
      .rejects.toThrow('inválido');
  });
});
