// Free, key-less nearby places and area search, based on OpenStreetMap data.
// Photon is a shared public server meant for light use, so don't call it on
// every keystroke.

import { Coords } from './locationService';
import { Area, SPORT_KEYWORDS, distanceKm } from './googlePlacesService';

const SPORTS_TAGS = ['leisure:sports_centre', 'leisure:stadium', 'leisure:pitch'];
const GAMING_TAGS = [
  'leisure:amusement_arcade', 'leisure:bowling_alley', 'leisure:adult_gaming_centre',
  'leisure:escape_game', 'leisure:trampoline_park', 'amenity:gaming', 'shop:video_games',
];
// OpenStreetMap files gyms under sports_centre, but they aren't places to play.
const NOT_A_VENUE = /fitness|\bgym\b/i;

const getJson = async (url: string) => {
  let res = await fetch(url);
  // The free server briefly refuses requests when busy; wait and try once more.
  if (res.status === 503 || res.status === 429) {
    await new Promise(resolve => setTimeout(resolve, 2000));
    res = await fetch(url);
  }
  if (!res.ok) throw new Error(`OpenStreetMap search HTTP ${res.status}`);
  return res.json();
};

const searchNearby = async (coords: Coords, radiusMeters: number, tags: string[]): Promise<any[]> => {
  const tagParams = tags.map(t => `&osm_tag=${t}`).join('');
  const data = await getJson(
    `https://photon.komoot.io/reverse?lat=${coords.latitude}&lon=${coords.longitude}` +
    `&radius=${radiusMeters / 1000}&limit=50${tagParams}`
  );
  return data.features || [];
};

export const getNearbyOsmPlaces = async (coords: Coords, radiusMeters: number): Promise<any[]> => {
  // One at a time: the free server rejects simultaneous requests.
  const gaming = await searchNearby(coords, radiusMeters, GAMING_TAGS);
  const sports = await searchNearby(coords, radiusMeters, SPORTS_TAGS);

  const toVenue = (f: any, isGaming: boolean) => {
    const p = f.properties;
    const [longitude, latitude] = f.geometry.coordinates;
    const matched = Object.keys(SPORT_KEYWORDS).filter(s => SPORT_KEYWORDS[s].test(p.name));
    const category = String(p.osm_value).replace(/_/g, ' ');
    return {
      id: `osm-${p.osm_type}${p.osm_id}`,
      source: 'osm',
      name: p.name,
      location: [p.street, p.district, p.city].filter(Boolean).join(', '),
      image: null,
      sports: isGaming ? ['Gaming', ...matched] : matched,
      category: category.charAt(0).toUpperCase() + category.slice(1),
      mapsUrl: `https://www.google.com/maps/dir/?api=1&destination=${latitude},${longitude}`,
      distanceKm: distanceKm(coords, { latitude, longitude }),
    };
  };

  // The same venue is often mapped more than once; keep one per name and spot.
  const seen = new Map<string, any>();
  const add = (f: any, isGaming: boolean) => {
    if (!f.properties?.name || NOT_A_VENUE.test(f.properties.name)) return;
    const venue = toVenue(f, isGaming);
    const key = `${venue.name.toLowerCase()}|${venue.distanceKm}`;
    if (!seen.has(key)) seen.set(key, venue);
  };
  gaming.forEach(f => add(f, true));
  sports.forEach(f => add(f, false));
  return [...seen.values()];
};

export const searchOsmAreas = async (query: string): Promise<Area[]> => {
  const layers = ['city', 'district', 'locality'].map(l => `&layer=${l}`).join('');
  const data = await getJson(
    `https://photon.komoot.io/api/?q=${encodeURIComponent(query)}&limit=5${layers}`
  );
  return (data.features || []).filter((f: any) => f.properties?.name).map((f: any) => {
    const p = f.properties;
    const [longitude, latitude] = f.geometry.coordinates;
    return {
      id: `${p.osm_type}${p.osm_id}`,
      name: p.name,
      address: [p.district, p.city, p.county, p.state, p.country].filter(Boolean).join(', '),
      coords: { latitude, longitude },
    };
  });
};
