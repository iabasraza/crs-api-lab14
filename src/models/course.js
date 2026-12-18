const mongoose = require('mongoose');
const schema = new mongoose.Schema({
  code: { type: String, required: true, unique: true },
  title: { type: String, required: true },
  department: { type: String, required: true },
  creditHours: { type: Number, required: true },
  capacity: { type: Number, required: true },
  enrolled: { type: Number, default: 0 },
}, { timestamps: true, versionKey: false });
module.exports = mongoose.models.Course || mongoose.model('Course', schema);
