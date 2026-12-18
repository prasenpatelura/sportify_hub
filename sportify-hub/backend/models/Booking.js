const { db } = require('../config/firebase');
const Venue = require('./Venue');
const { docToObject } = require('../utils/serialize');

const COLLECTION = 'bookings';
const col = () => db.collection(COLLECTION);
const toBooking = docToObject;

// Single-field query (matches the rest of this file) so no Firestore composite
// index is needed — date/timeSlot filtering happens in application code.
async function findByVenueId(venueId) {
  const snap = await col().where('venueId', '==', String(venueId)).get();
  return snap.docs.map(toBooking);
}

async function findByVenueAndDate(venueId, date) {
  const bookings = await findByVenueId(venueId);
  return bookings.filter((b) => b.date === date && b.status !== 'Cancelled');
}

// The check and the write share a transaction so two people can't book one slot.
async function create(data) {
  const { venueId, date, timeSlot } = data;
  const ref = col().doc();
  await db.runTransaction(async (tx) => {
    const snap = await tx.get(col().where('venueId', '==', String(venueId)));
    const taken = snap.docs
      .map(toBooking)
      .some((b) => b.date === date && b.timeSlot === timeSlot && b.status !== 'Cancelled');
    if (taken) {
      const err = new Error('This time slot was just booked by someone else. Please pick another.');
      err.status = 409;
      throw err;
    }
    const now = new Date();
    tx.set(ref, { ...data, createdAt: now, updatedAt: now });
  });
  return toBooking(await ref.get());
}
async function findByUserId(userId) {
  const snap = await col().where('userId', '==', String(userId)).get();
  const bookings = snap.docs.map(toBooking);

  const venues = await Venue.findByIds(bookings.map((b) => b.venueId));
  const venueMap = new Map(venues.map((v) => [v._id, v]));

  return bookings.map((b) => ({ ...b, venueId: venueMap.get(b.venueId) || b.venueId }));
}

async function findById(id) {
  const booking = toBooking(await col().doc(String(id)).get());
  if (!booking) return null;

  const venue = await Venue.findById(booking.venueId);
  return { ...booking, venueId: venue || booking.venueId };
}

async function cancelById(id) {
  await col().doc(String(id)).update({ status: 'Cancelled', updatedAt: new Date() });
}

module.exports = { create, findByUserId, findById, findByVenueAndDate, cancelById };
