const { db } = require('../config/firebase');
const { FieldValue } = require('firebase-admin/firestore');

// Removes a user and everything tied to them. The user document goes last so a
// failed run can simply be retried.
async function deleteAccount(userId) {
  const id = String(userId);
  const [bookings, messages, hosted, joined] = await Promise.all([
    db.collection('bookings').where('userId', '==', id).get(),
    db.collection('messages').where('senderId', '==', id).get(),
    db.collection('games').where('hostId', '==', id).get(),
    db.collection('games').where('players', 'array-contains', id).get(),
  ]);

  const hostedIds = new Set(hosted.docs.map((d) => d.id));
  await Promise.all([
    ...[...bookings.docs, ...messages.docs, ...hosted.docs].map((d) => d.ref.delete()),
    ...joined.docs
      .filter((d) => !hostedIds.has(d.id))
      .map((d) => d.ref.update({ players: FieldValue.arrayRemove(id) })),
  ]);
  await db.collection('users').doc(id).delete();
}

module.exports = { deleteAccount };
