const express = require('express');
const router = express.Router();
const Message = require('../models/Message');
const Game = require('../models/Game');
const { requireAuth } = require('../middleware/auth');

// Get messages for a specific game room
router.get('/:gameId', requireAuth, async (req, res) => {
  try {
    const game = await Game.findById(req.params.gameId);
    if (!game?.players.includes(req.user._id)) return res.status(403).json({ message: 'Join this match to see its chat' });

    const messages = await Message.findByGameId(req.params.gameId);
    res.json(messages);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

module.exports = router;