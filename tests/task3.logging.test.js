// Graded Task 3: log redaction and levels
const request = require('supertest');
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const createApp = require('../src/app');
const { lines } = require('../src/utils/logger');
const auth = require('./helpers');

let app;
const PASSWORD = 'S3cret-Pass-For-Test';
beforeAll(async () => {
  await mongoose.connect(process.env.MONGO_URI);
  app = await createApp();
  await mongoose.connection.collection('users').updateOne({ email: 'logtest@test.local' },
    { $set: { email: 'logtest@test.local', role: 'student', passwordHash: await bcrypt.hash(PASSWORD, 4) } }, { upsert: true });
});
afterAll(async () => {
  await mongoose.connection.collection('users').deleteOne({ email: 'logtest@test.local' });
  await mongoose.disconnect();
});

test('login never writes the password or the Authorization header to any log line', async () => {
  const jwt = auth.teacher();
  const ok = await request(app).post('/api/auth/login').set({ Authorization: `Bearer ${jwt}`, 'x-correlation-id': 'login-ok' })
    .send({ email: 'logtest@test.local', password: PASSWORD });
  expect(ok.status).toBe(200);
  await request(app).post('/api/auth/login').set('x-correlation-id', 'login-bad')
    .send({ email: 'logtest@test.local', password: 'wrong-password-123' });
  const dump = JSON.stringify(lines);
  expect(dump).not.toContain(PASSWORD);
  expect(dump).not.toContain('wrong-password-123');
  expect(dump).not.toContain(jwt);
  expect(dump).not.toContain(ok.body.accessToken);
});

test('a failed login produces a warn line with the email', async () => {
  await request(app).post('/api/auth/login').set('x-correlation-id', 'login-warn')
    .send({ email: 'logtest@test.local', password: 'nope-nope-nope' });
  const warn = lines.find((l) => l.correlationId === 'login-warn' && l.level === 40);
  expect(warn).toBeDefined();
  expect(warn.email).toBe('logtest@test.local');
  expect(warn.msg).toBe('login failed');
});

test('an unhandled error produces an error line with the request correlation id', async () => {
  const res = await request(app).get('/api/v1/_boom').set('x-correlation-id', 'boom-001');
  expect(res.status).toBe(500);
  expect(res.body.error.code).toBe('INTERNAL_ERROR');
  expect(JSON.stringify(res.body)).not.toContain('boom: unexpected'); // no internals leaked to client
  const err = lines.find((l) => l.correlationId === 'boom-001' && l.level === 50);
  expect(err).toBeDefined();
  expect(err.msg).toBe('unhandled error');
  expect(err.err.message).toContain('boom');
});
