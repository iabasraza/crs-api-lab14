const jwt = require('jsonwebtoken');
const token = (role, opts = {}) =>
  jwt.sign({ sub: 'u-' + role, role, email: role + '@test.local' }, process.env.JWT_ACCESS_SECRET, { expiresIn: '5m', ...opts });
module.exports = {
  teacher: () => token('teacher'),
  student: () => token('student'),
  admin: () => token('admin'),
  expired: () => token('teacher', { expiresIn: -10 }),
  tampered: () => token('teacher').slice(0, -4) + 'aaaa',
  bearer: (t) => ({ Authorization: `Bearer ${t}` }),
};
