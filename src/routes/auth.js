const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const User = require('../models/user');
const { ApiError } = require('../utils/errors');
const { logger } = require('../utils/logger');

const router = express.Router();

router.post('/login', async (req, res) => {
  const { email, password } = req.body || {};
  if (typeof email !== 'string' || typeof password !== 'string') {
    throw new ApiError(422, 'VALIDATION_FAILED', 'email and password are required');
  }
  const user = await User.findOne({ email }).lean();
  if (!user || !(await bcrypt.compare(password, user.passwordHash))) {
    logger.warn({ email }, 'login failed'); // never the password
    throw new ApiError(401, 'INVALID_CREDENTIALS', 'Invalid email or password');
  }
  const accessToken = jwt.sign({ sub: String(user._id), role: user.role, email: user.email },
    process.env.JWT_ACCESS_SECRET, { expiresIn: '15m' });
  logger.info({ email, role: user.role }, 'login succeeded');
  res.json({ accessToken });
});

module.exports = router;
