// node scripts/buildCollection.js  ->  postman/crs.collection.json + postman/local.env.json
const fs = require('node:fs');
const test = (...lines) => ({ listen: 'test', script: { type: 'text/javascript', exec: lines } });
const req = (name, method, path, { body, auth = true, tokenVar = 'token', tests = [] } = {}) => ({
  name,
  event: [test(...tests)],
  request: {
    method,
    header: [{ key: 'Content-Type', value: 'application/json' },
      ...(auth ? [{ key: 'Authorization', value: `Bearer {{${tokenVar}}}` }] : [])],
    url: { raw: `{{baseUrl}}${path}`, host: ['{{baseUrl}}'], path: path.split('/').filter(Boolean) },
    ...(body ? { body: { mode: 'raw', raw: JSON.stringify(body) } } : {}),
  },
});
const status = (n) => `pm.test('status ${n}', () => pm.response.to.have.status(${n}));`;
const code = (c) => `pm.test('error ${c}', () => pm.expect(pm.response.json().error.code).to.eql('${c}'));`;
const saveToken = (v) => `pm.environment.set('${v}', pm.response.json().accessToken);`;
const login = (name, who, v) => req(name, 'POST', '/api/auth/login', { auth: false,
  body: { email: `{{${who}Email}}`, password: `{{${who}Password}}` }, tests: [status(200), saveToken(v)] });
const good = { code: 'PMN101', title: 'Postman Course', department: 'CS', creditHours: 3, capacity: 30 };

const collection = {
  info: { name: 'CRS API', schema: 'https://schema.getpostman.com/json/collection/v2.1.0/collection.json' },
  event: [test( // collection-level checks run for every request
    "pm.test('has correlation id header', () => pm.response.to.have.header('x-correlation-id'));",
    "pm.test('under 500 ms', () => pm.expect(pm.response.responseTime).to.be.below(500));")],
  item: [
    { name: '01_Success', item: [
      req('Health', 'GET', '/health', { auth: false, tests: [status(200)] }),
      login('Login as teacher (saves token)', 'teacher', 'token'),
      req('List courses', 'GET', '/api/v1/courses', { auth: false, tests: [status(200)] }),
      req('Create course', 'POST', '/api/v1/courses', { body: good,
        tests: [status(201), "pm.test('Location set', () => pm.response.to.have.header('Location'));"] }),
      // Task 1 (success side)
      req('Get course by code', 'GET', '/api/v1/courses/PMN101', { auth: false,
        tests: [status(200), "pm.test('right course', () => pm.expect(pm.response.json().data.code).to.eql('PMN101'));"] }),
      // Task 2 (valid PATCH)
      req('Patch course (valid)', 'PATCH', '/api/v1/courses/PMN101', { body: { title: 'Postman Course Renamed' },
        tests: [status(200), "pm.test('title changed', () => pm.expect(pm.response.json().data.title).to.eql('Postman Course Renamed'));"] }),
    ] },
    { name: '02_Validation', item: [
      req('Missing fields', 'POST', '/api/v1/courses', { body: {}, tests: [status(422), code('VALIDATION_FAILED')] }),
      req('Wrong type', 'POST', '/api/v1/courses', { body: { ...good, code: 'PMN102', creditHours: 'x' }, tests: [status(422)] }),
      // Task 1 (404 contract)
      req('Unknown course code', 'GET', '/api/v1/courses/PMN404', { auth: false,
        tests: [status(404), code('NOT_FOUND'), "pm.test('status field is 404', () => pm.expect(pm.response.json().error.status).to.eql(404));"] }),
      // Task 2
      req('Patch: change code', 'PATCH', '/api/v1/courses/PMN101', { body: { code: 'PMN999' }, tests: [status(422), code('READ_ONLY_FIELD')] }),
      req('Patch: unknown course', 'PATCH', '/api/v1/courses/PMN404', { body: { title: 'Nothing here' }, tests: [status(404), code('NOT_FOUND')] }),
    ] },
    { name: '03_Auth', item: [
      req('No token', 'POST', '/api/v1/courses', { auth: false, body: good, tests: [status(401)] }),
      req('Malformed token', 'DELETE', '/api/v1/courses/PMN101', { auth: false, tests: [status(401)] }),
      login('Login as student (saves studentToken)', 'student', 'studentToken'),
      req('Patch as student', 'PATCH', '/api/v1/courses/PMN101', { tokenVar: 'studentToken', body: { title: 'Hacked title' },
        tests: [status(403), code('FORBIDDEN')] }),
      req('Delete as student', 'DELETE', '/api/v1/courses/PMN101', { tokenVar: 'studentToken', tests: [status(403)] }),
    ] },
    { name: '04_Cleanup', item: [
      login('Login as admin (saves adminToken)', 'admin', 'adminToken'),
      req('Delete course', 'DELETE', '/api/v1/courses/PMN101', { tokenVar: 'adminToken', tests: [status(204)] }),
    ] },
  ],
};
fs.mkdirSync('postman', { recursive: true });
fs.writeFileSync('postman/crs.collection.json', JSON.stringify(collection, null, 2));
const v = (key, value) => ({ key, value, enabled: true });
fs.writeFileSync('postman/local.env.json', JSON.stringify({ name: 'local', values: [
  v('baseUrl', 'http://localhost:3000'),
  v('teacherEmail', 'teacher@example.com'), v('teacherPassword', 'password123'),
  v('studentEmail', 'student@example.com'), v('studentPassword', 'password123'),
  v('adminEmail', 'admin@example.com'), v('adminPassword', 'password123'),
  v('token', ''), v('studentToken', ''), v('adminToken', '')] }, null, 2));
console.log('wrote postman/crs.collection.json and postman/local.env.json');
