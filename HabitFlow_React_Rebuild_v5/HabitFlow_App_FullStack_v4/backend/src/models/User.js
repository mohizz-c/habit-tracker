const mongoose = require('mongoose');
const userSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true, maxlength: 50 },
  email: { type: String, required: true, unique: true, lowercase: true, trim: true, maxlength: 254 },
  password: { type: String, required: true },
  theme: { type: String, enum: ['light', 'dark'], default: 'light' },
  language: { type: String, enum: ['en', 'ta'], default: 'en' },
  timezone: { type: String, default: 'UTC', maxlength: 64 },
  emailVerified: { type: Boolean, default: false },
  // Guest accounts can use the app immediately and later be upgraded without losing data.
  isGuest: { type: Boolean, default: false },
  // Only SHA-256 hashes of one-time tokens are stored, never the tokens themselves.
  verifyTokenHash: { type: String, select: false },
  verifyExpires: { type: Date, select: false },
  resetTokenHash: { type: String, select: false },
  resetExpires: { type: Date, select: false },
  joinedAt: { type: Date, default: Date.now }
});
module.exports = mongoose.model('User', userSchema);
