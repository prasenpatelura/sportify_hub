const jwt = require('jsonwebtoken');
const User = require('../models/User');

// Resolves a token to a live user, so tokens of deleted accounts stop working.
async function userFromToken(token) {
  if (!token) return null;
  try {
    const { id } = jwt.verify(token, process.env.JWT_SECRET);
    return await User.findById(id);
  } catch (error) {
    if (error instanceof jwt.JsonWebTokenError) return null;
    throw error;
  }
}

// `code` lets the app tell an expired session apart from a wrong password.
async function requireAuth(req, res, next) {
  try {
    const user = await userFromToken(req.headers.authorization?.split(' ')[1]);
    if (!user) return res.status(401).json({ code: 'AUTH_REQUIRED', message: 'Please log in again.' });
    req.user = user;
    next();
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
}

module.exports = { requireAuth, userFromToken };
