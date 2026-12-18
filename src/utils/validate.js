const { ApiError } = require('./errors');

const RULES = {
  code: (v) => typeof v === 'string' && /^[A-Z]{2,4}\d{3}$/.test(v) || 'must be like CS101',
  title: (v) => typeof v === 'string' && v.trim().length >= 3 && v.length <= 100 || 'must be 3-100 characters',
  department: (v) => typeof v === 'string' && v.trim().length >= 2 || 'must be at least 2 characters',
  creditHours: (v) => Number.isInteger(v) && v >= 1 && v <= 6 || 'must be an integer 1-6',
  capacity: (v) => Number.isInteger(v) && v >= 1 && v <= 500 || 'must be an integer 1-500',
};
const FIELDS = Object.keys(RULES);

// whitelist: unknown fields (e.g. `enrolled`) are dropped -> no mass assignment
function validateCourse(body, { partial = false } = {}) {
  const input = body && typeof body === 'object' && !Array.isArray(body) ? body : {};
  const details = [];
  const clean = {};
  for (const f of FIELDS) {
    if (input[f] === undefined) {
      if (!partial) details.push({ field: f, message: 'is required' });
      continue;
    }
    const ok = RULES[f](input[f]);
    if (ok !== true) details.push({ field: f, message: ok });
    else clean[f] = typeof input[f] === 'string' ? input[f].trim() : input[f];
  }
  if (details.length) throw new ApiError(422, 'VALIDATION_FAILED', 'Request validation failed', details);
  return clean;
}
module.exports = { validateCourse };
