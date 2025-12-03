import { describe, it, expect } from 'vitest';
import { generateGoogleMapsUrl } from './googleMapsUrl';
import type { Route } from '../types';

describe('generateGoogleMapsUrl', () => {
  it('should generate a URL with start point and single stop', () => {
    const route: Route = {
      vehicleId: 'vehicle-1',
      stops: [
        {
          address: '456 Elm St, City, State',
          location: { lat: 40.7128, lng: -74.0060 }
        }
      ],
      totalDistance: 5000,
      totalDuration: 600
    };
    const startPoint = '123 Main St, City, State';

    const url = generateGoogleMapsUrl(route, startPoint);

    expect(url).toContain('https://www.google.com/maps/dir/?api=1');
    expect(url).toContain('origin=123%20Main%20St%2C%20City%2C%20State');
    expect(url).toContain('destination=40.7128,-74.006');
    expect(url).not.toContain('waypoints=');
  });

  it('should generate a URL with start point and multiple stops', () => {
    const route: Route = {
      vehicleId: 'vehicle-1',
      stops: [
        {
          address: '456 Elm St',
          location: { lat: 40.7128, lng: -74.0060 }
        },
        {
          address: '789 Oak Ave',
          location: { lat: 40.7589, lng: -73.9851 }
        },
        {
          address: '321 Pine Rd',
          location: { lat: 40.7306, lng: -73.9352 }
        }
      ],
      totalDistance: 15000,
      totalDuration: 1800
    };
    const startPoint = '123 Main St';

    const url = generateGoogleMapsUrl(route, startPoint);

    expect(url).toContain('https://www.google.com/maps/dir/?api=1');
    expect(url).toContain('origin=123%20Main%20St');
    expect(url).toContain('destination=40.7306,-73.9352'); // Last stop
    expect(url).toContain('waypoints=40.7128,-74.006|40.7589,-73.9851'); // First two stops
  });

  it('should handle empty stops by using start point as destination', () => {
    const route: Route = {
      vehicleId: 'vehicle-1',
      stops: [],
      totalDistance: 0,
      totalDuration: 0
    };
    const startPoint = '123 Main St, City';

    const url = generateGoogleMapsUrl(route, startPoint);

    expect(url).toContain('https://www.google.com/maps/dir/?api=1');
    expect(url).toContain('origin=123%20Main%20St%2C%20City');
    expect(url).toContain('destination=123%20Main%20St%2C%20City');
  });

  it('should properly encode special characters in start point', () => {
    const route: Route = {
      vehicleId: 'vehicle-1',
      stops: [
        {
          address: 'Destination',
          location: { lat: 40.7128, lng: -74.0060 }
        }
      ],
      totalDistance: 5000,
      totalDuration: 600
    };
    const startPoint = '123 Main St & 5th Ave, New York, NY';

    const url = generateGoogleMapsUrl(route, startPoint);

    expect(url).toContain('origin=123%20Main%20St%20%26%205th%20Ave%2C%20New%20York%2C%20NY');
  });
});
