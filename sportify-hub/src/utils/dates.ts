const DAY_NAMES = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const pad = (n: number) => String(n).padStart(2, '0');

// Local calendar date; toISOString() would give yesterday early in the morning in India.
export const localIso = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;

export const nextSevenDays = () => {
  const today = new Date();
  return Array.from({ length: 7 }, (_, i) => {
    const d = new Date(today);
    d.setDate(today.getDate() + i);
    return { day: DAY_NAMES[d.getDay()], date: String(d.getDate()), iso: localIso(d) };
  });
};

// Reads both "06:00 PM" (bookings) and "18:00" (games).
const toDate = (iso: string, time: string) => {
  const match = /^(\d{1,2}):(\d{2})(?:\s*(AM|PM))?$/i.exec((time || '').trim());
  if (!match) return null;
  let hour = Number(match[1]);
  if (match[3]) hour = (hour % 12) + (match[3].toUpperCase() === 'PM' ? 12 : 0);
  const d = new Date(`${iso}T${pad(hour)}:${match[2]}:00`);
  return Number.isNaN(d.getTime()) ? null : d;
};

export const isPast = (iso: string, time: string) => {
  const d = toDate(iso, time);
  return !d || d <= new Date();
};

export const friendlyDate = (iso: string) => {
  const d = new Date(`${iso}T00:00:00`);
  if (Number.isNaN(d.getTime())) return iso;
  const tomorrow = new Date();
  tomorrow.setDate(tomorrow.getDate() + 1);
  if (iso === localIso(new Date())) return 'Today';
  if (iso === localIso(tomorrow)) return 'Tomorrow';
  return d.toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short' });
};
