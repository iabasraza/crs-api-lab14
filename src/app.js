const express = require('express');
const mongoose = require('mongoose');
const correlation = require('./middleware/correlation');
const { ApiError, body } = require('./utils/errors');
const { logger } = require('./utils/logger');

async function createApp() {
  if (mongoose.connection.readyState === 0) await mongoose.connect(process.env.MONGO_URI);

  const app = express();
  app.disable('x-powered-by');
  app.use(correlation); // first middleware: every later log line carries the id
  app.use(express.json({ limit: '100kb' }));

  app.get('/health', (_req, res) => res.json({ status: 'ok' }));
  // remember the mount prefix so the access log can print the route pattern even when an error leaves the router
  const mount = (prefix, router) => app.use(prefix, (req, _res, next) => { req.mountPath = prefix; next(); }, router);
  mount('/api/auth', require('./routes/auth'));
  mount('/api/v1/courses', require('./routes/courses'));

  if (process.env.NODE_ENV === 'test') { // used only by the logging test (Task 3)
    app.get('/api/v1/_boom', () => { throw new Error('boom: unexpected failure'); });
  }

  app.use((req, _res, next) => next(new ApiError(404, 'NOT_FOUND', `No route ${req.method} ${req.path}`)));

  // eslint-disable-next-line no-unused-vars
  app.use((err, _req, res, _next) => {
    if (err.type === 'entity.parse.failed') err = new ApiError(400, 'BAD_JSON', 'Malformed JSON body');
    if (err instanceof ApiError) {
      return res.status(err.status).json(body(err.status, err.code, err.message, err.details));
    }
    logger.error({ err }, 'unhandled error');
    res.status(500).json(body(500, 'INTERNAL_ERROR', 'Internal server error'));
  });
  return app;
}

module.exports = createApp;
