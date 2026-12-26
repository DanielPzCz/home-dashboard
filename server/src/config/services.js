const fs = require('node:fs');
const path = require('node:path');

const REQUIRED = ['id', 'name', 'url'];

function validateService(service, index) {
  for (const key of REQUIRED) {
    if (typeof service[key] !== 'string' || service[key].trim() === '') {
      throw new Error(`services[${index}]: falta el campo "${key}"`);
    }
  }
  if (!/^[a-z0-9-]+$/.test(service.id)) {
    throw new Error(`services[${index}]: el id "${service.id}" solo admite a-z, 0-9 y guiones`);
  }
  new URL(service.url); // lanza si la URL no es válida
  return {
    id: service.id,
    name: service.name,
    url: service.url,
    container: service.container || null,
    description: service.description || '',
    public: service.public !== false,
  };
}

function loadServices(file) {
  const raw = JSON.parse(fs.readFileSync(path.resolve(file), 'utf8'));
  if (!Array.isArray(raw) || raw.length === 0) {
    throw new Error('services.json debe ser una lista con al menos un servicio');
  }
  const services = raw.map(validateService);
  const ids = new Set();
  for (const s of services) {
    if (ids.has(s.id)) throw new Error(`id repetido: ${s.id}`);
    ids.add(s.id);
  }
  return services;
}

module.exports = { loadServices, validateService };
