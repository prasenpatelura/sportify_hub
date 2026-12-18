// REST client — points to the Express + Firestore API in ./backend, hosted on Vercel.

const BASE_URL = 'https://sportify-backend-neon.vercel.app/api';

let _token: string | null = null;
let _onSessionExpired: () => void = () => {};

export const setSessionExpiredHandler = (handler: () => void) => {
  _onSessionExpired = handler;
};

export const setAuthToken = (token: string | null) => {
  _token = token;
};

const headers = () => ({
  'Content-Type': 'application/json',
  ..._token ? { Authorization: `Bearer ${_token}` } : {},
});

const handleResponse = async (res: Response) => {
  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    if (body.code === 'AUTH_REQUIRED' && _token) _onSessionExpired();
    throw new Error(body.message || `HTTP ${res.status}`);
  }
  return res.json();
};

// ─── Auth ────────────────────────────────────────────────────────────────────
export const apiSignup = async (username: string, password: string, name?: string) => {
  const res = await fetch(`${BASE_URL}/auth/signup`, {
    method: 'POST', headers: headers(), body: JSON.stringify({ username, password, name }),
  });
  return handleResponse(res);
};

export const apiLogin = async (username: string, password: string) => {
  const res = await fetch(`${BASE_URL}/auth/login`, {
    method: 'POST', headers: headers(), body: JSON.stringify({ username, password }),
  });
  return handleResponse(res);
};

export const apiGetProfile = async () => {
  const res = await fetch(`${BASE_URL}/auth/profile`, { headers: headers() });
  return handleResponse(res);
};

export const apiUpdateProfile = async (data: { name: string; avatar?: string }) => {
  const res = await fetch(`${BASE_URL}/auth/profile`, {
    method: 'PUT', headers: headers(), body: JSON.stringify(data),
  });
  return handleResponse(res);
};

export const apiDeleteAccount = async (password: string) => {
  const res = await fetch(`${BASE_URL}/auth/account`, {
    method: 'DELETE', headers: headers(), body: JSON.stringify({ password }),
  });
  return handleResponse(res);
};
export const apiChangePassword = async (userId: string, currentPassword: string, newPassword: string) => {
  const res = await fetch(`${BASE_URL}/auth/password`, {
    method: 'PUT', headers: headers(), body: JSON.stringify({ userId, currentPassword, newPassword }),
  });
  return handleResponse(res);
};

// ─── Players ─────────────────────────────────────────────────────────────────
export const apiGetPlayersByIds = async (ids: string[]) => {
  const res = await fetch(`${BASE_URL}/players?ids=${ids.join(',')}`, { headers: headers() });
  return handleResponse(res);
};

// ─── Venues ──────────────────────────────────────────────────────────────────
export const apiGetVenues = async () => {
  const res = await fetch(`${BASE_URL}/venues`, { headers: headers() });
  return handleResponse(res);
};

export const apiGetVenueById = async (id: string) => {
  const res = await fetch(`${BASE_URL}/venues/${id}`, { headers: headers() });
  return handleResponse(res);
};

export const apiGetNearbyVenues = async (lat: number, lng: number, radius = 10000) => {
  const res = await fetch(`${BASE_URL}/venues/nearby?lat=${lat}&lng=${lng}&radius=${radius}`, { headers: headers() });
  return handleResponse(res);
};

// ─── Games ───────────────────────────────────────────────────────────────────
export const apiGetGames = async () => {
  const res = await fetch(`${BASE_URL}/games`, { headers: headers() });
  return handleResponse(res);
};

export const apiGetNearbyGames = async (lat: number, lng: number, radius = 10000) => {
  const res = await fetch(`${BASE_URL}/games?lat=${lat}&lng=${lng}&radius=${radius}`, { headers: headers() });
  return handleResponse(res);
};

export const apiJoinGame = async (gameId: string, userId: string) => {
  const res = await fetch(`${BASE_URL}/games/${gameId}/join`, {
    method: 'POST', headers: headers(), body: JSON.stringify({ userId }),
  });
  return handleResponse(res);
};

export const apiCreateGame = async (data: {
  hostId: string; sport: string; skillLevel: string; venueId: string;
  date: string; time: string; maxPlayers: number;
}) => {
  const res = await fetch(`${BASE_URL}/games`, {
    method: 'POST', headers: headers(), body: JSON.stringify(data),
  });
  return handleResponse(res);
};

// ─── Bookings ────────────────────────────────────────────────────────────────
export const apiCreateBooking = async (data: {
  userId: string; venueId: string; date: string; timeSlot: string;
  status?: string; venueName?: string; venueLocation?: string; venueMapsUrl?: string;
}) => {
  const res = await fetch(`${BASE_URL}/bookings`, {
    method: 'POST', headers: headers(), body: JSON.stringify(data),
  });
  return handleResponse(res);
};

export const apiCancelBooking = async (id: string) => {
  const res = await fetch(`${BASE_URL}/bookings/${id}`, { method: 'DELETE', headers: headers() });
  return handleResponse(res);
};
export const apiGetUserBookings = async (userId: string) => {
  const res = await fetch(`${BASE_URL}/bookings/user/${userId}`, { headers: headers() });
  return handleResponse(res);
};

export const apiGetBookingById = async (id: string) => {
  const res = await fetch(`${BASE_URL}/bookings/${id}`, { headers: headers() });
  return handleResponse(res);
};

export const apiGetVenueBookings = async (venueId: string, date: string) => {
  const res = await fetch(`${BASE_URL}/bookings/venue/${venueId}?date=${date}`, { headers: headers() });
  return handleResponse(res);
};
