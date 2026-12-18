require('dotenv').config({ quiet: true });
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const User = require('../src/models/user');

const users = [
  ['teacher@example.com', 'password123', 'teacher'],
  ['student@example.com', 'password123', 'student'],
  ['admin@example.com', 'password123', 'admin'],
];
(async () => {
  await mongoose.connect(process.env.MONGO_URI);
  for (const [email, pw, role] of users) {
    await User.updateOne({ email }, { email, role, passwordHash: await bcrypt.hash(pw, 10) }, { upsert: true });
  }
  console.log(`seeded ${users.length} demo users into ${mongoose.connection.name}`);
  await mongoose.disconnect();
})().catch((e) => { console.error(e); process.exit(1); });
