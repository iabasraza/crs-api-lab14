const pino = require('pino');
const { AsyncLocalStorage } = require('node:async_hooks');

const als = new AsyncLocalStorage();
const lines = []; // captured log lines, used only by tests
const stream = process.env.NODE_ENV === 'test'
  ? { write: (s) => lines.push(JSON.parse(s)) }
  : process.stdout;

const logger = pino({
  level: process.env.LOG_LEVEL || 'info',
  base: { service: 'crs-api' },
  serializers: { err: pino.stdSerializers.err },
  redact: ['req.headers.authorization', 'password', 'accessToken', '*.password', '*.accessToken', '*.authorization'],
  mixin() { // runs on every log call
    const store = als.getStore();
    return store ? { correlationId: store.correlationId } : {};
  },
}, stream);

module.exports = { logger, als, lines };
