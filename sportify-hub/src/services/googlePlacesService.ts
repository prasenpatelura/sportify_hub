// Nearby sports venues and gaming zones from Google's Places API (New).
// The key comes from sportify-hub/.env. EXPO_PUBLIC_ values are bundled into the
// app and are visible to users, so restrict the key in Google Cloud Console.

import { Coords } from './locationService';

const API_KEY = process.env.EXPO_PUBLIC_GOOGLE_PLACES_API_KEY || '';
const BASE_URL = 'https://places.googleapis.com/v1';

const FIELD_MASK = [
  'id', 'displayName', 'shortFormattedAddress', 'location', 'rating',
  'photos', 'googleMapsUri', 'primaryTypeDisplayName',
].map(f => `places.${f}`).join(',');

// Google returns at most 20 places per request, so each group is fetched
// separately to stop one kind of venue crowding out the other.
const SPORTS_TYPES = ['sports_complex', 'sports_club', 'athletic_field', 'stadium'];
const GAMING_TYPES = ['video_arcade', 'amusement_center', 'bowling_alley'];

export const SPORT_KEYWORDS: Record<string, RegExp> = {
  Football: /football|soccer|futsal|turf/i,
  Cricket: /cricket|turf/i,
  Badminton: /badminton|shuttle/i,
  Basketball: /basketball/i,
  Tennis: /(?<!table )tennis/i,
};

export const hasGooglePlacesKey = API_KEY.length > 0;

export const distanceKm = (a: Coords, b: Coords) => {
  const rad = (deg: number) => (deg * Math.PI) / 180;
  const h =
    Math.sin(rad(b.latitude - a.latitude) / 2) ** 2 +
    Math.cos(rad(a.latitude)) * Math.cos(rad(b.latitude)) *
    Math.sin(rad(b.longitude - a.longitude) / 2) ** 2;
  return Number((6371 * 2 * Math.atan2(Math.sqrt(h), Math.sqrt(1 - h))).toFixed(1));
};

const searchNearby = async (coords: Coords, radius: number, includedTypes: string[]): Promise<any[]> => {
  const res = await fetch(`${BASE_URL}/places:searchNearby`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'X-Goog-Api-Key': API_KEY,
      'X-Goog-FieldMask': FIELD_MASK,
    },
    body: JSON.stringify({
      includedTypes,
      maxResultCount: 20,
      rankPreference: 'DISTANCE',
      locationRestriction: { circle: { center: coords, radius } },
    }),
  });
  const body = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(body.error?.message || `Google Places HTTP ${res.status}`);
  return body.places || [];
};

export const getNearbyGooglePlaces = async (coords: Coords, radiusMeters: number): Promise<any[]> => {
  const [sports, gaming] = await Promise.all([
    searchNearby(coords, radiusMeters, SPORTS_TYPES),
    searchNearby(coords, radiusMeters, GAMING_TYPES),
  ]);

  const toVenue = (p: any, isGaming: boolean) => {
    const name = p.displayName?.text || 'Unnamed venue';
    const matched = Object.keys(SPORT_KEYWORDS).filter(s => SPORT_KEYWORDS[s].test(name));
    const photo = p.photos?.[0];
    return {
      id: `google-${p.id}`,
      source: 'google',
      name,
      location: p.shortFormattedAddress || '',
      rating: p.rating,
      image: photo ? `${BASE_URL}/${photo.name}/media?maxWidthPx=800&key=${API_KEY}` : null,
      photoCredit: photo?.authorAttributions?.[0]?.displayName,
      sports: isGaming ? ['Gaming', ...matched] : matched,
      category: p.primaryTypeDisplayName?.text,
      mapsUrl: p.googleMapsUri,
      distanceKm: p.location ? distanceKm(coords, p.location) : undefined,
    };
  };

  // A place can match both groups; keep the gaming entry so its filter finds it.
  const byId = new Map<string, any>();
  sports.forEach(p => byId.set(p.id, toVenue(p, false)));
  gaming.forEach(p => byId.set(p.id, toVenue(p, true)));
  return [...byId.values()];
};

export interface Area {
  id: string;
  name: string;
  address: string;
  coords: Coords;
}

// Looks up a typed area, city or landmark so the user can pick the right match.
export const searchAreas = async (query: string): Promise<Area[]> => {
  const res = await fetch(`${BASE_URL}/places:searchText`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'X-Goog-Api-Key': API_KEY,
      'X-Goog-FieldMask': 'places.id,places.displayName,places.formattedAddress,places.location',
    },
    body: JSON.stringify({ textQuery: query, pageSize: 5 }),
  });
  const body = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(body.error?.message || `Google Places HTTP ${res.status}`);
  return (body.places || [])
    .filter((p: any) => p.location)
    .map((p: any) => ({
      id: p.id,
      name: p.displayName?.text || p.formattedAddress || query,
      address: p.formattedAddress || '',
      coords: p.location,
    }));
};
