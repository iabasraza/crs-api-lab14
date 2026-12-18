// Graded Task 1: the 404 contract
const request = require('supertest');
const mongoose = require('mongoose');
const createApp = require('../src/app');
const auth = require('./helpers');

let app;
beforeAll(async () => { await mongoose.connect(process.env.MONGO_URI); app = await createApp(); });
beforeEach(async () => { await mongoose.connection.collection('courses').deleteMany({ code: /^TST/ }); });
afterAll(async () => { await mongoose.disconnect(); });

describe('GET /api/v1/courses/:code', () => {
  test('happy path returns the course', async () => {
    await request(app).post('/api/v1/courses').set(auth.bearer(auth.teacher()))
      .send({ code: 'TST201', title: 'Found Course', department: 'CS', creditHours: 3, capacity: 25 });
    const res = await request(app).get('/api/v1/courses/TST201');
    expect(res.status).toBe(200);
    expect(res.body.data).toMatchObject({ code: 'TST201', title: 'Found Course', enrolled: 0 });
  });
  test('unknown code returns the exact 404 error contract', async () => {
    const res = await request(app).get('/api/v1/courses/TST404');
    expect(res.status).toBe(404);
    expect(res.body.error).toMatchObject({ status: 404, code: 'NOT_FOUND' });
  });
});
