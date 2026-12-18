// All data calls go through the Express backend in ./backend. Failures are
// thrown so screens can show an error instead of made-up sample data.

import {
  apiGetVenues, apiGetVenueById, apiGetNearbyVenues, apiGetGames, apiGetNearbyGames,
  apiJoinGame, apiCreateGame, apiCreateBooking, apiCancelBooking, apiGetUserBookings,
  apiGetBookingById, apiGetPlayersByIds, apiGetVenueBookings,
} from './backendApi';
import { isPast } from '../utils/dates';

const asList = (data: any): any[] => (Array.isArray(data) ? data : []);

const normaliseVenue = (v: any) => ({
  id: v._id || v.id,
  name: v.name,
  location: typeof v.location === 'string' ? v.location : (v.location?.address || ''),
  price: v.pricePerHour ?? v.price,
  rating: v.rating,
  image: (v.images && v.images[0]) || v.image || 'https://images.unsplash.com/photo-1579952363873-27f3bade9f55',
  sports: v.sports || [],
  distanceKm: v.distanceKm,
});

// Map venues aren't in the venues collection, so the backend returns a bare id
// for them; use the name and address saved on the booking instead.
const normaliseBooking = (b: any) => {
  let venue: any = null;
  if (b.venueId && typeof b.venueId === 'object') venue = normaliseVenue(b.venueId);
  else if (b.venueName) venue = { id: b.venueId, name: b.venueName, location: b.venueLocation, mapsUrl: b.venueMapsUrl };
  return { ...b, id: b._id || b.id, venue };
};

const normaliseGame = (g: any) => ({
  id: g._id || g.id,
  sport: g.sport,
  level: g.skillLevel || g.level || 'Intermediate',
  date: g.date,
  time: g.time,
  location: g.venueId?.name || g.location || 'Venue to be decided',
  players: g.players || [],
  maxPlayers: g.maxPlayers || 10,
  status: g.status || 'open',
  distanceKm: g.distanceKm,
  hostId: g.hostId && typeof g.hostId === 'object' ? g.hostId._id : g.hostId,
  hostName: g.hostId && typeof g.hostId === 'object' ? g.hostId.name : undefined,
});

const upcomingGames = (data: any) =>
  asList(data)
    .map(normaliseGame)
    .filter(g => !isPast(g.date, g.time))
    .sort((a, b) => `${a.date}${a.time}`.localeCompare(`${b.date}${b.time}`));

// ─── Venues ──────────────────────────────────────────────────────────────────
export const getVenuesFromDB = async (): Promise<any[]> =>
  asList(await apiGetVenues()).map(normaliseVenue);

export const getNearbyVenuesFromDB = async (lat: number, lng: number, radiusMeters = 10000): Promise<any[]> =>
  asList(await apiGetNearbyVenues(lat, lng, radiusMeters)).map(normaliseVenue);

export const getVenueDetailsFromDB = async (id: string): Promise<any> =>
  normaliseVenue(await apiGetVenueById(id));

// ─── Games ───────────────────────────────────────────────────────────────────
export const getGamesFromDB = async (): Promise<any[]> => upcomingGames(await apiGetGames());

export const getNearbyGamesFromDB = async (lat: number, lng: number, radiusMeters = 10000): Promise<any[]> =>
  upcomingGames(await apiGetNearbyGames(lat, lng, radiusMeters));

type GamesListener = { onData: (games: any[]) => void; onError?: () => void };
let listeners: GamesListener[] = [];
let pollInterval: ReturnType<typeof setInterval> | null = null;

const loadGames = async (targets: () => GamesListener[]) => {
  try {
    const games = await getGamesFromDB();
    targets().forEach(l => l.onData(games));
  } catch {
    targets().forEach(l => l.onError?.());
  }
};

export const subscribeToGames = (onData: GamesListener['onData'], onError?: () => void): (() => void) => {
  const listener = { onData, onError };
  listeners.push(listener);
  loadGames(() => listeners.filter(l => l === listener));

  if (!pollInterval) pollInterval = setInterval(() => loadGames(() => listeners), 15000);

  return () => {
    listeners = listeners.filter(l => l !== listener);
    if (listeners.length === 0 && pollInterval) {
      clearInterval(pollInterval);
      pollInterval = null;
    }
  };
};

export const refreshGames = () => loadGames(() => listeners);

export const joinGameInDB = async (gameId: string, userId: string): Promise<void> => {
  await apiJoinGame(gameId, userId);
  refreshGames();
};

export const createGameInDB = async (data: Parameters<typeof apiCreateGame>[0]): Promise<void> => {
  await apiCreateGame(data);
  refreshGames();
};

// Joins the soonest open match for a sport.
export const quickJoinGameInDB = async (userId: string, sport: string): Promise<any> => {
  const game = (await getGamesFromDB()).find(
    g => g.sport === sport && g.players.length < g.maxPlayers && !g.players.includes(userId)
  );
  if (!game) throw new Error(`No open ${sport} matches right now. You can host one from the Play tab.`);
  await joinGameInDB(game.id, userId);
  return { ...game, players: [...game.players, userId] };
};

// Names only decorate the roster, so a failure falls back to "Player".
export const getPlayersByIdsFromDB = async (ids: string[]): Promise<Record<string, { name: string; avatar?: string }>> => {
  const unique = [...new Set(ids)].filter(Boolean);
  if (!unique.length) return {};
  try {
    return Object.fromEntries(
      asList(await apiGetPlayersByIds(unique)).map(u => [u._id || u.id, { name: u.name, avatar: u.avatar }])
    );
  } catch {
    return {};
  }
};

// ─── Bookings ────────────────────────────────────────────────────────────────
export const bookSlotInDB = async (
  userId: string,
  venueId: string,
  venueName: string,
  date: string,
  timeSlot: string,
  externalVenue?: { location?: string; mapsUrl?: string }
): Promise<any> => {
  // Map venues haven't agreed to take bookings from us, so they stay Pending.
  const external = externalVenue && {
    status: 'Pending',
    venueName,
    venueLocation: externalVenue.location || '',
    venueMapsUrl: externalVenue.mapsUrl || '',
  };
  const booking = await apiCreateBooking({ userId, venueId, date, timeSlot, ...external });
  return { ...booking, id: booking._id || booking.id };
};

// Slots already taken at a venue on a date, so the booking screen can grey them out.
export const getBookedSlotsFromDB = async (venueId: string, date: string): Promise<string[]> =>
  asList(await apiGetVenueBookings(venueId, date)).map(b => b.timeSlot);

export const getUserBookingsFromDB = async (userId: string): Promise<any[]> =>
  asList(await apiGetUserBookings(userId))
    .map(normaliseBooking)
    .sort((a, b) => String(b.date).localeCompare(String(a.date)));

export const getBookingDetailsFromDB = async (id: string): Promise<any> =>
  normaliseBooking(await apiGetBookingById(id));

export const cancelBookingInDB = async (id: string): Promise<void> => {
  await apiCancelBooking(id);
};
