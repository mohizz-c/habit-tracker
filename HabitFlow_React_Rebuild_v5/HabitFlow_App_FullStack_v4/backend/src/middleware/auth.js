const mongoose = require('mongoose');
const requireAuth = (req, res, next) =>
  req.session && req.session.userId ? next() : res.status(401).json({ message: 'Please log in first.' });
/** Wraps async controllers so thrown errors become a clean 500 response. */
const wrap = fn => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(e => {
  console.error(e.message);
  res.status(500).json({ message: 'Something went wrong. Please try again.' });
});
const validId = (req, res, next) =>
  mongoose.isValidObjectId(req.params.id) ? next() : res.status(400).json({ message: 'Invalid id.' });
module.exports = { requireAuth, wrap, validId };
