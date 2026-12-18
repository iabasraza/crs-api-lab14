const express = require('express');
const svc = require('../services/course.service');
const { authenticate, requireRole } = require('../middleware/auth');
const { validateCourse } = require('../utils/validate');
const { ApiError } = require('../utils/errors');

const router = express.Router();

router.get('/', async (_req, res) => res.json({ data: await svc.list() }));
router.get('/:code', async (req, res) => res.json({ data: await svc.get(req.params.code) }));

router.post('/', authenticate, requireRole('teacher', 'admin'), async (req, res) => {
  const course = await svc.create(validateCourse(req.body));
  res.status(201).location(`/api/v1/courses/${course.code}`).json({ data: course });
});

router.patch('/:code', authenticate, requireRole('teacher', 'admin'), async (req, res) => {
  if (req.body && req.body.code !== undefined) {
    throw new ApiError(422, 'READ_ONLY_FIELD', 'code cannot be changed', [{ field: 'code', message: 'is read-only' }]);
  }
  res.json({ data: await svc.update(req.params.code, validateCourse(req.body, { partial: true })) });
});

router.delete('/:code', authenticate, requireRole('admin'), async (req, res) => {
  await svc.remove(req.params.code);
  res.status(204).end();
});

module.exports = router;
