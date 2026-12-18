const Course = require('../models/course');
const { ApiError } = require('../utils/errors');
const { logger } = require('../utils/logger');

const list = () => Course.find().sort({ code: 1 }).lean();

async function get(code) {
  const c = await Course.findOne({ code }).lean();
  if (!c) throw new ApiError(404, 'NOT_FOUND', `Course ${code} not found`);
  return c;
}

async function create(data) {
  if (await Course.exists({ code: data.code })) {
    throw new ApiError(409, 'DUPLICATE_CODE', `Course ${data.code} already exists`);
  }
  const course = (await Course.create(data)).toObject();
  logger.info({ event: 'db.course.saved', code: course.code }, 'db: course persisted');
  return course;
}

async function update(code, patch) {
  if (patch.code !== undefined) throw new ApiError(422, 'READ_ONLY_FIELD', 'code cannot be changed', [{ field: 'code', message: 'is read-only' }]);
  const c = await Course.findOneAndUpdate({ code }, patch, { new: true, runValidators: true }).lean();
  if (!c) throw new ApiError(404, 'NOT_FOUND', `Course ${code} not found`);
  logger.info({ event: 'db.course.updated', code }, 'db: course updated');
  return c;
}

async function remove(code) {
  const r = await Course.deleteOne({ code });
  if (!r.deletedCount) throw new ApiError(404, 'NOT_FOUND', `Course ${code} not found`);
  logger.info({ event: 'db.course.deleted', code }, 'db: course deleted');
}

module.exports = { list, get, create, update, remove };
