const express = require('express');
const router = express.Router();
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const { deleteAccount } = require('../models/account');
const { requireAuth } = require('../middleware/auth');
const { rateLimit } = require('../middleware/rateLimit');

const MIN_PASSWORD = 6;
const limitAttempts = rateLimit({ windowMs: 10 * 60 * 1000, max: 30 });

const generateToken = (id) => jwt.sign({ id }, process.env.JWT_SECRET, { expiresIn: '30d' });

const profileResponse = (user) => ({
  _id: user._id,
  name: user.name,
  username: user.username,
  avatar: user.avatar,
  xp: user.xp,
  level: user.level,
  streak: user.streak,
  badges: user.badges,
  matchesPlayed: user.matchesPlayed,
  winRate: user.winRate,
});

const authResponse = (user) => ({ ...profileResponse(user), token: generateToken(user._id) });

const areStrings = (...values) => values.every((v) => typeof v === 'string' && v.length > 0);

router.post('/signup', limitAttempts, async (req, res) => {
  const { name, username, password } = req.body || {};
  if (!areStrings(username, password)) return res.status(400).json({ message: 'username and password are required' });
  if (!/^[A-Za-z0-9._-]{3,30}$/.test(username)) {
    return res.status(400).json({ message: 'Username must be 3-30 letters, numbers, dots, dashes or underscores.' });
  }
  if (password.length < MIN_PASSWORD) {
    return res.status(400).json({ message: `Password must be at least ${MIN_PASSWORD} characters.` });
  }

  try {
    const existing = await User.findByUsername(username);
    if (existing) return res.status(409).json({ message: 'Username is already taken' });

    const displayName = typeof name === 'string' ? name.trim().slice(0, 60) : '';
    const user = await User.createWithUsername({ name: displayName, username, password });
    res.json(authResponse(user));
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

router.post('/login', limitAttempts, async (req, res) => {
  const { username, password } = req.body || {};
  if (!areStrings(username, password)) return res.status(400).json({ message: 'username and password are required' });

  try {
    const user = await User.findByUsername(username);
    if (!user || !(await User.verifyPassword(user, password))) {
      return res.status(401).json({ message: 'Invalid username or password' });
    }

    res.json(authResponse(user));
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

router.put('/password', limitAttempts, requireAuth, async (req, res) => {
  const { currentPassword, newPassword } = req.body || {};
  if (!areStrings(currentPassword, newPassword)) {
    return res.status(400).json({ message: 'currentPassword and newPassword are required' });
  }
  if (newPassword.length < MIN_PASSWORD) {
    return res.status(400).json({ message: `Password must be at least ${MIN_PASSWORD} characters.` });
  }
  try {
    if (!(await User.verifyPassword(req.user, currentPassword))) {
      return res.status(401).json({ message: 'Current password is incorrect' });
    }
    await User.updatePassword(req.user._id, newPassword);
    res.json({ success: true });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

router.get('/profile', requireAuth, (req, res) => res.json(profileResponse(req.user)));

router.put('/profile', requireAuth, async (req, res) => {
  const { name, avatar } = req.body || {};
  if (typeof name !== 'string' || !name.trim()) return res.status(400).json({ message: 'Please enter your name.' });
  if (avatar && !/^https:\/\/\S+$/.test(String(avatar))) {
    return res.status(400).json({ message: 'Photo link must start with https://' });
  }
  try {
    const user = await User.updateById(req.user._id, {
      name: name.trim().slice(0, 60),
      avatar: avatar ? String(avatar).slice(0, 500) : '',
    });
    res.json(profileResponse(user));
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

router.delete('/account', limitAttempts, requireAuth, async (req, res) => {
  const { password } = req.body || {};
  try {
    if (!areStrings(password) || !(await User.verifyPassword(req.user, password))) {
      return res.status(401).json({ message: 'Password is incorrect' });
    }
    await deleteAccount(req.user._id);
    res.json({ success: true });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

module.exports = router;
