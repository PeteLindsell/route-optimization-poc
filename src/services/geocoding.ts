// Geocoding service for converting addresses to lat/lng coordinates

import type { Location } from '../types';

/**
 * Error thrown when geocoding fails
 */
export class GeocodingError extends Error {
  public readonly address: string;
  
  constructor(message: string, address: string) {
    super(message);
    this.name = 'GeocodingError';
    this.address = address;
  }
}

/**
 * Cached geocoding result
 */
interface CachedGeocode {
  latitude: number;
  longitude: number;
  timestamp: number;
}

/**
 * Geocoding cache structure
 */
interface GeocodingCache {
  [address: string]: CachedGeocode;
}

const GEOCODING_CACHE_KEY = 'route-optimization-geocoding-cache';

/**
 * Response from Google Geocoding API
 */
interface GeocodingResponse {
  results: Array<{
    geometry: {
      location: {
        lat: number;
        lng: number;
      };
    };
    formatted_address: string;
  }>;
  status: string;
  error_message?: string;
}

/**
 * Convert an address string to latitude/longitude coordinates using Google Geocoding API
 * 
 * @param address - The address to geocode
 * @param apiKey - Google API key (NOT bearer token - Geocoding API only supports API keys)
 * @returns Location object with latitude and longitude
 * @throws GeocodingError if the address cannot be geocoded
 */
export async function geocodeAddress(
  address: string,
  apiKey: string
): Promise<Location> {
  if (!address || address.trim().length === 0) {
    throw new GeocodingError('Address cannot be empty', address);
  }

  if (!apiKey || apiKey.trim().length === 0) {
    throw new GeocodingError('API key is required for geocoding', address);
  }

  // Check cache first
  const cached = getCachedGeocode(address);
  if (cached) {
    return cached;
  }

  const encodedAddress = encodeURIComponent(address.trim());
  const url = `https://maps.googleapis.com/maps/api/geocode/json?address=${encodedAddress}&key=${apiKey}`;

  try {
    const response = await fetch(url);
    
    if (!response.ok) {
      throw new GeocodingError(
        `HTTP error: ${response.status} ${response.statusText}`,
        address
      );
    }

    const data: GeocodingResponse = await response.json();

    // Handle API-level errors
    if (data.status === 'REQUEST_DENIED') {
      throw new GeocodingError(
        `API request denied: ${data.error_message || 'Invalid API key or Geocoding API not enabled in your Google Cloud project'}`,
        address
      );
    }

    if (data.status === 'ZERO_RESULTS') {
      throw new GeocodingError(
        `No results found for address: "${address}". Please verify the address is correct.`,
        address
      );
    }

    if (data.status === 'OVER_QUERY_LIMIT') {
      throw new GeocodingError(
        'API quota exceeded. Please try again later.',
        address
      );
    }

    if (data.status === 'INVALID_REQUEST') {
      throw new GeocodingError(
        `Invalid geocoding request for address: "${address}"`,
        address
      );
    }

    if (data.status !== 'OK' || !data.results || data.results.length === 0) {
      throw new GeocodingError(
        `Failed to geocode address: "${address}". Status: ${data.status}`,
        address
      );
    }

    // Return the first result's location
    const location = data.results[0].geometry.location;
    const result: Location = {
      latitude: location.lat,
      longitude: location.lng,
    };
    
    // Cache the successful result
    cacheGeocode(address, result);
    
    return result;
  } catch (error) {
    if (error instanceof GeocodingError) {
      // Do not cache failed geocoding attempts
      throw error;
    }

    // Handle network errors
    if (error instanceof TypeError && error.message.includes('fetch')) {
      throw new GeocodingError(
        'Network error: Unable to connect to geocoding service. Please check your internet connection.',
        address
      );
    }

    // Handle other unexpected errors
    throw new GeocodingError(
      `Unexpected error while geocoding address "${address}": ${error instanceof Error ? error.message : String(error)}`,
      address
    );
  }
}

/**
 * Load geocoding cache from localStorage
 * @returns Geocoding cache object
 */
function loadGeocodingCache(): GeocodingCache {
  try {
    const serialized = localStorage.getItem(GEOCODING_CACHE_KEY);
    
    if (!serialized) {
      return {};
    }

    const parsed = JSON.parse(serialized);
    
    // Validate the structure
    if (typeof parsed !== 'object' || parsed === null) {
      console.warn('Invalid geocoding cache structure, ignoring');
      return {};
    }

    return parsed as GeocodingCache;
  } catch (error) {
    console.error('Failed to load geocoding cache from localStorage:', error);
    return {};
  }
}

/**
 * Save geocoding cache to localStorage
 * @param cache - Geocoding cache to save
 */
function saveGeocodingCache(cache: GeocodingCache): void {
  try {
    const serialized = JSON.stringify(cache);
    localStorage.setItem(GEOCODING_CACHE_KEY, serialized);
  } catch (error) {
    if (error instanceof Error) {
      // Check for quota exceeded error
      if (error.name === 'QuotaExceededError' || 
          error.message.includes('quota') || 
          error.message.includes('storage')) {
        console.warn('Browser storage quota exceeded. Geocoding cache not saved.');
      } else {
        console.error('Failed to save geocoding cache:', error.message);
      }
    }
  }
}

/**
 * Get cached geocoding result for an address
 * @param address - Address to look up in cache
 * @returns Cached location or null if not found
 */
export function getCachedGeocode(address: string): Location | null {
  const cache = loadGeocodingCache();
  const normalizedAddress = address.trim().toLowerCase();
  const cached = cache[normalizedAddress];
  
  if (!cached) {
    return null;
  }

  return {
    latitude: cached.latitude,
    longitude: cached.longitude,
  };
}

/**
 * Store geocoding result in cache
 * @param address - Address that was geocoded
 * @param location - Geocoded location
 */
export function cacheGeocode(address: string, location: Location): void {
  const cache = loadGeocodingCache();
  const normalizedAddress = address.trim().toLowerCase();
  
  cache[normalizedAddress] = {
    latitude: location.latitude,
    longitude: location.longitude,
    timestamp: Date.now(),
  };
  
  saveGeocodingCache(cache);
}

/**
 * Geocode multiple addresses in parallel
 * 
 * @param addresses - Array of addresses to geocode
 * @param apiKey - Google API key with Geocoding API access
 * @returns Array of Location objects in the same order as input addresses
 * @throws GeocodingError if any address fails to geocode
 */
export async function geocodeAddresses(
  addresses: string[],
  apiKey: string
): Promise<Location[]> {
  const geocodingPromises = addresses.map(address => 
    geocodeAddress(address, apiKey)
  );
  
  return Promise.all(geocodingPromises);
}
