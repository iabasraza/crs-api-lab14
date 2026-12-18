const jwt = require('jsonwebtoken');
const { ApiError } = require('../utils/errors');

// reads the secret on each call so tests can set it before/after import
const authenticate = (req, _res, next) => {
  const m = /^Bearer (.+)$/.exec(req.get('authorization') || '');
  if (!m) return next(new ApiError(401, 'UNAUTHENTICATED', 'Missing or malformed bearer token'));
  try {
    const p = jwt.verify(m[1], process.env.JWT_ACCESS_SECRET);
    req.user = { id: p.sub, role: p.role, email: p.email };
    next();
  } catch (e) {
    if (e.name === 'TokenExpiredError') return next(new ApiError(401, 'TOKEN_EXPIRED', 'Access token expired'));
    next(new ApiError(401, 'INVALID_TOKEN', 'Invalid access token'));
  }
};

const requireRole = (...roles) => (req, _res, next) =>
  roles.includes(req.user.role) ? next() : next(new ApiError(403, 'FORBIDDEN', 'Insufficient role'));

module.exports = { authenticate, requireRole };
