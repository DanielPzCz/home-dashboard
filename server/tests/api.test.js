const request = require('supertest');
const { createApp } = require('../src/app');
const { createFakeStore } = require('./fakeStore');

const NOW = Date.UTC(2026, 11, 20, 12);
const services = [
  { id: 'news', name: 'NewsExplorer', url: 'http://news', container: 'news-api', description: '', public: true },
  { id: 'cloud', name: 'Nextcloud', url: 'http://cloud', container: 'nextcloud', description: '', public: false },
];
const docker = { listContainers: async () => [{ name: 'news-api', state: 'running', status: 'Up 2 days' }] };

function setup(publicMode = false) {
  const store = createFakeStore();
  store.checks.push(
    { serviceId: 'news', ok: true, responseMs: 100, checkedAt: new Date(NOW - 120000) },
    { serviceId: 'news', ok: false, responseMs: null, error: 'HTTP 502', checkedAt: new Date(NOW - 60000) },
  );
  const app = createApp({ services, store, docker, publicMode, now: () => NOW });
  return { app, store };
}

describe('GET /api/status', () => {
  test('devuelve estado, uptime y contenedor', async () => {
    const { app } = setup();
    const res = await request(app).get('/api/status').expect(200);
    const news = res.body.services.find((s) => s.id === 'news');
    expect(news).toMatchObject({ status: 'down', lastError: 'HTTP 502', uptime24h: 50, avgMs24h: 100 });
    expect(news.container.state).toBe('running');
    const cloud = res.body.services.find((s) => s.id === 'cloud');
    expect(cloud).toMatchObject({ status: 'unknown', container: { state: 'missing' } });
  });

  test('sin datos de Docker no marca contenedores como missing', async () => {
    const store = createFakeStore();
    const app = createApp({ services, store, docker: { listContainers: async () => null }, now: () => NOW });
    const res = await request(app).get('/api/status').expect(200);
    expect(res.body.dockerAvailable).toBe(false);
    expect(res.body.services.every((s) => s.container === null)).toBe(true);
  });

  test('en modo público oculta servicios privados, URLs y contenedores', async () => {
    const { app } = setup(true);
    const res = await request(app).get('/api/status').expect(200);
    expect(res.body.services.map((s) => s.id)).toEqual(['news']);
    expect(res.body.services[0].url).toBeUndefined();
    expect(res.body.services[0].container).toBeNull();
  });
});

describe('GET /api/services/:id/history', () => {
  test('404 si no existe', async () => {
    const { app } = setup();
    await request(app).get('/api/services/nope/history').expect(404);
  });

  test('limita las horas a una semana', async () => {
    const { app } = setup();
    const res = await request(app).get('/api/services/news/history?hours=9999').expect(200);
    expect(res.body.hours).toBe(168);
    expect(res.body.buckets).toHaveLength(28);
  });

  test('servicio privado no aparece en modo público', async () => {
    const { app } = setup(true);
    await request(app).get('/api/services/cloud/history').expect(404);
  });
});

describe('GET /api/ip', () => {
  test('no existe en modo público', async () => {
    const { app } = setup(true);
    await request(app).get('/api/ip').expect(404);
  });
});
