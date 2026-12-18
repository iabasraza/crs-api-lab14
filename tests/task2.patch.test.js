// Graded Task 2: PATCH matrix
const request = require('supertest');
const mongoose = require('mongoose');
const createApp = require('../src/app');
const auth = require('./helpers');

let app;
const base = { code: 'TST301', title: 'Patch Course', department: 'CS', creditHours: 3, capacity: 30 };
beforeAll(async () => { await mongoose.connect(process.env.MONGO_URI); app = await createApp(); });
beforeEach(async () => {
  await mongoose.connection.collection('courses').deleteMany({ code: /^TST/ });
  await request(app).post('/api/v1/courses').set(auth.bearer(auth.teacher())).send(base);
});
afterAll(async () => { await mongoose.disconnect(); });

describe('PATCH /api/v1/courses/:code', () => {
  test('valid change returns 200 with the updated course', async () => {
    const res = await request(app).patch('/api/v1/courses/TST301').set(auth.bearer(auth.teacher())).send({ title: 'Renamed Course', capacity: 40 });
    expect(res.status).toBe(200);
    expect(res.body.data).toMatchObject({ code: 'TST301', title: 'Renamed Course', capacity: 40 });
  });
  test('changing code returns 422 READ_ONLY_FIELD', async () => {
    const res = await request(app).patch('/api/v1/courses/TST301').set(auth.bearer(auth.teacher())).send({ code: 'TST999' });
    expect(res.status).toBe(422);
    expect(res.body.error.code).toBe('READ_ONLY_FIELD');
  });
  test('unknown course returns 404 NOT_FOUND', async () => {
    const res = await request(app).patch('/api/v1/courses/TST404').set(auth.bearer(auth.teacher())).send({ title: 'Nothing here' });
    expect(res.status).toBe(404);
    expect(res.body.error.code).toBe('NOT_FOUND');
  });
  test('a student token returns 403 FORBIDDEN', async () => {
    const res = await request(app).patch('/api/v1/courses/TST301').set(auth.bearer(auth.student())).send({ title: 'Hacked title' });
    expect(res.status).toBe(403);
    expect(res.body.error.code).toBe('FORBIDDEN');
  });
  test('invalid value is rejected and mass assignment ignored', async () => {
    const bad = await request(app).patch('/api/v1/courses/TST301').set(auth.bearer(auth.teacher())).send({ capacity: -5 });
    expect(bad.status).toBe(422);
    const ok = await request(app).patch('/api/v1/courses/TST301').set(auth.bearer(auth.teacher())).send({ enrolled: 99 });
    expect(ok.body.data.enrolled).toBe(0);
  });
});
