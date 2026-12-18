// Uses Google Places when a key is set in .env, otherwise free OpenStreetMap data.
import { getNearbyGooglePlaces, hasGooglePlacesKey, searchAreas as searchGoogleAreas } from './googlePlacesService';
import { getNearbyOsmPlaces, searchOsmAreas } from './osmPlacesService';

export type { Area } from './googlePlacesService';

export const placesCredit = hasGooglePlacesKey ? 'Google Maps' : '© OpenStreetMap contributors';
export const getNearbyPlaces = hasGooglePlacesKey ? getNearbyGooglePlaces : getNearbyOsmPlaces;
export const searchAreas = hasGooglePlacesKey ? searchGoogleAreas : searchOsmAreas;