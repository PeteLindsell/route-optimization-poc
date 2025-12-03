import { describe, it, expect, beforeEach, vi } from 'vitest';
import { geocodeAddress, getCachedGeocode } from './geocoding';

describe('Geocoding cache integration', () => {
  beforeEach(() => {
    // Clear localStorage before each test
    localStorage.clear();
  });

  it('should use cache on subsequent calls to avoid API requests', async () => {
    // Mock fetch to track API calls
    const mockFetch = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        status: 'OK',
        results: [{
          geometry: {
            location: {
              lat: 40.7128,
              lng: -74.006
            }
          },
          formatted_address: '123 Main St, New York, NY'
        }]
      })
    });
    
    globalThis.fetch = mockFetch as any;

    const address = '123 Main St';
    const apiKey = 'test-api-key';

    // First call should hit the API
    const result1 = await geocodeAddress(address, apiKey);
    expect(mockFetch).toHaveBeenCalledTimes(1);
    expect(result1).toEqual({ latitude: 40.7128, longitude: -74.006 });

    // Verify it's in cache
    const cached = getCachedGeocode(address);
    expect(cached).toEqual({ latitude: 40.7128, longitude: -74.006 });

    // Second call should use cache, not hit API
    const result2 = await geocodeAddress(address, apiKey);
    expect(mockFetch).toHaveBeenCalledTimes(1); // Still only 1 call
    expect(result2).toEqual({ latitude: 40.7128, longitude: -74.006 });

    // Third call with different casing should also use cache
    const result3 = await geocodeAddress('123 MAIN ST', apiKey);
    expect(mockFetch).toHaveBeenCalledTimes(1); // Still only 1 call
    expect(result3).toEqual({ latitude: 40.7128, longitude: -74.006 });
  });

  it('should not cache failed geocoding attempts', async () => {
    // Mock fetch to return an error
    const mockFetch = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        status: 'ZERO_RESULTS',
        results: []
      })
    });
    
    globalThis.fetch = mockFetch as any;

    const address = 'Invalid Address XYZ123';
    const apiKey = 'test-api-key';

    // First call should fail
    await expect(geocodeAddress(address, apiKey)).rejects.toThrow();
    expect(mockFetch).toHaveBeenCalledTimes(1);

    // Verify it's NOT in cache
    const cached = getCachedGeocode(address);
    expect(cached).toBeNull();

    // Second call should hit API again (not cached)
    await expect(geocodeAddress(address, apiKey)).rejects.toThrow();
    expect(mockFetch).toHaveBeenCalledTimes(2); // Called twice
  });
});
