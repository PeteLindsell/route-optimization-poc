import { describe, it, expect, beforeEach, vi } from 'vitest';
import { getCachedGeocode, cacheGeocode } from './geocoding';

describe('Geocoding cache', () => {
  beforeEach(() => {
    // Clear localStorage before each test
    localStorage.clear();
    // Clear all mocks
    vi.clearAllMocks();
  });

  it('should cache successful geocoding results', () => {
    const address = '123 Main St';
    const location = { latitude: 40.7128, longitude: -74.006 };

    // Cache the location
    cacheGeocode(address, location);

    // Retrieve from cache
    const cached = getCachedGeocode(address);

    expect(cached).toEqual(location);
  });

  it('should return null for addresses not in cache', () => {
    const cached = getCachedGeocode('Non-existent address');
    expect(cached).toBeNull();
  });

  it('should normalize addresses for cache lookup', () => {
    const address = '123 Main St';
    const location = { latitude: 40.7128, longitude: -74.006 };

    // Cache with one format
    cacheGeocode(address, location);

    // Retrieve with different casing and whitespace
    const cached1 = getCachedGeocode('  123 MAIN ST  ');
    const cached2 = getCachedGeocode('123 main st');

    expect(cached1).toEqual(location);
    expect(cached2).toEqual(location);
  });

  it('should persist cache across function calls', () => {
    const address1 = '123 Main St';
    const location1 = { latitude: 40.7128, longitude: -74.006 };
    const address2 = '456 Oak Ave';
    const location2 = { latitude: 40.7589, longitude: -73.9851 };

    // Cache multiple addresses
    cacheGeocode(address1, location1);
    cacheGeocode(address2, location2);

    // Both should be retrievable
    expect(getCachedGeocode(address1)).toEqual(location1);
    expect(getCachedGeocode(address2)).toEqual(location2);
  });
});
