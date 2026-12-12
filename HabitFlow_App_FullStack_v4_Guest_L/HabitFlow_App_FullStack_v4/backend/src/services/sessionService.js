const mongoose = require('mongoose');
/** Deletes a user's stored sessions (connect-mongo "sessions" collection), optionally keeping one. Best effort. */
async function revokeSessions(userId, exceptSid) {
  try {
    const filter = { session: { $regex: `"userId":"${String(userId)}"` } };
    if (exceptSid) filter._id = { $ne: exceptSid };
    await mongoose.connection.collection('sessions').deleteMany(filter);
  } catch (e) { console.error('Session revoke skipped:', e.message); }
}
module.exports = { revokeSessions };
