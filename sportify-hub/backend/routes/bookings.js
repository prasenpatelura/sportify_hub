const express = require('express');
const router = express.Router();
const Booking = require('../models/Booking');
const Venue = require('../models/Venue');
const { requireAuth } = require('../middleware/auth');
const { istToday, isIsoDate } = require('../utils/time');

const text = (value, max) => (typeof value === 'string' ? value.slice(0, max) : '');

// Create booking for the logged-in user
router.post('/', requireAuth, async (req, res) => {
  try {
    const { venueId, date, timeSlot, venueName, venueLocation, venueMapsUrl } = req.body || {};
    if (typeof venueId !== 'string' || !venueId || venueId.includes('/') || !text(timeSlot, 20)) {
      return res.status(400).json({ message: 'venueId, date and timeSlot are required' });
    }
    if (!isIsoDate(date) || date < istToday()) return res.status(400).json({ message: 'Please choose a valid date.' });

    const booking = { userId: req.user._id, venueId, date, timeSlot: text(timeSlot, 20) };
    if (await Venue.findById(venueId)) {
      booking.status = 'Confirmed';
    } else {
      // Map venue that hasn't signed up with us: only ever a request.
      if (!text(venueName, 200)) return res.status(404).json({ message: 'Venue not found' });
      booking.status = 'Pending';
      booking.venueName = text(venueName, 200);
      booking.venueLocation = text(venueLocation, 300);
      booking.venueMapsUrl = /^https:\/\//.test(venueMapsUrl || '') ? text(venueMapsUrl, 500) : '';
    }

    res.status(201).json(await Booking.create(booking));
  } catch (error) {
    res.status(error.status || 500).json({ message: error.message });
  }
});

// Get the logged-in user's bookings
router.get('/user/:userId', requireAuth, async (req, res) => {
  if (req.params.userId !== req.user._id) return res.status(403).json({ message: 'Not your bookings' });
  try {
    res.json(await Booking.findByUserId(req.user._id));
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Taken slots for a venue on a date. Public, so it must not reveal who booked.
router.get('/venue/:venueId', async (req, res) => {
  try {
    const { date } = req.query;
    if (!date) return res.status(400).json({ message: 'date query param is required' });
    const bookings = await Booking.findByVenueAndDate(req.params.venueId, String(date));
    res.json(bookings.map((b) => ({ date: b.date, timeSlot: b.timeSlot })));
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Loads a booking only if it belongs to the caller; others get the same 404.
async function ownBooking(req, res, next) {
  try {
    const booking = await Booking.findById(req.params.id);
    if (!booking || booking.userId !== req.user._id) return res.status(404).json({ message: 'Booking not found' });
    req.booking = booking;
    next();
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
}

router.get('/:id', requireAuth, ownBooking, (req, res) => res.json(req.booking));

// Cancel booking: frees the slot but keeps it in the user's history
router.delete('/:id', requireAuth, ownBooking, async (req, res) => {
  try {
    await Booking.cancelById(req.params.id);
    res.json({ message: 'Booking cancelled' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

module.exports = router;
