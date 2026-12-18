const express = require('express');
const router = express.Router();
const User = require('../models/User');
const { requireAuth } = require('../middleware/auth');

// What other players may see. Never include location, username or password.
const publicPlayer = (u) => ({ _id: u._id, name: u.name, avatar: u.avatar, level: u.level });

// GET /api/players?ids=id1,id2,id3 — batch-fetch player names/avatars (e.g. a match roster)
router.get('/', async (req, res) => {
  try {
    const { ids } = req.query;
    if (!ids) return res.status(400).json({ message: 'ids query param is required' });

    const users = await User.findByIds(String(ids).split(',').slice(0, 60));
    res.json(users.map(publicPlayer));
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// PUT /api/players/location — update current user location
router.put('/location', requireAuth, async (req, res) => {
  try {
    const { latitude, longitude, city } = req.body || {};
    if (latitude == null || longitude == null) {
      return res.status(400).json({ message: 'latitude and longitude are required' });
    }

    await User.updateById(req.user._id, {
      latitude,
      longitude,
      city: city || '',
      location: {
        type: 'Point',
        coordinates: [parseFloat(longitude), parseFloat(latitude)],
      },
      locationEnabled: true,
      lastSeen: new Date(),
    });

    res.json({ success: true });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// GET /api/players/nearby?lat=&lng=&radius=5000
router.get('/nearby', requireAuth, async (req, res) => {
  try {
    const { lat, lng, radius = 5000 } = req.query;
    if (!lat || !lng) return res.status(400).json({ message: 'lat and lng required' });

    const results = await User.findNearby({
      lat: parseFloat(lat),
      lng: parseFloat(lng),
      radiusMeters: parseFloat(radius),
      excludeUserId: req.user._id,
    });

    // Whole kilometres only, so nobody's exact position can be worked out.
    res.json(results.map((u) => ({ ...publicPlayer(u), distanceKm: Math.max(1, Math.round(u.distanceKm)) })));
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

module.exports = router;