const path = require('node:path');
const express = require('express');
const helmet = require('helmet');
const cors = require('cors');
const { rateLimit } = require('express-rate-limit');
const { createApiRouter } = require('./routes/api');

function createApp({ services, store, docker, publicMode = false, corsOrigin, staticDir, now }) {
  const app = express();
  app.disable('x-powered-by');
  app.use(helmet());
  if (corsOrigin) app.use(cors({ origin: corsOrigin }));
  app.use('/api', rateLimit({ windowMs: 60 * 1000, limit: 120 }));
  app.use('/api', createApiRouter({ services, store, docker, publicMode, now }));

  // En producción, Express también sirve el build de React.
  if (staticDir) {
    app.use(express.static(staticDir));
    app.get(/^\/(?!api\/).*/, (req, res) => res.sendFile(path.resolve(staticDir, 'index.html')));
  }

  app.use((req, res) => res.status(404).json({ message: 'Ruta no encontrada' }));
  // eslint-disable-next-line no-unused-vars
  app.use((err, req, res, next) => {
    console.error(err);
    res.status(500).json({ message: 'Error interno del servidor' });
  });
  return app;
}

module.exports = { createApp };
