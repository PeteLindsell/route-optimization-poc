/**
 * Example usage of generateGoogleMapsUrl
 * 
 * This file demonstrates how to use the Google Maps URL generator
 * with sample route data.
 */

import { generateGoogleMapsUrl } from './googleMapsUrl';
import type { Route } from '../types';

// Example 1: Route with multiple stops
const exampleRoute: Route = {
  vehicleId: 'vehicle-1',
  stops: [
    {
      address: '1600 Amphitheatre Parkway, Mountain View, CA',
      location: { lat: 37.4220, lng: -122.0841 }
    },
    {
      address: '1 Apple Park Way, Cupertino, CA',
      location: { lat: 37.3349, lng: -122.0090 }
    },
    {
      address: '1 Infinite Loop, Cupertino, CA',
      location: { lat: 37.3318, lng: -122.0312 }
    }
  ],
  totalDistance: 25000,
  totalDuration: 1800
};

const startPoint = 'San Francisco International Airport, CA';

const url = generateGoogleMapsUrl(exampleRoute, startPoint);

console.log('Generated Google Maps URL:');
console.log(url);
console.log('\nThis URL will open Google Maps with:');
console.log('- Origin: San Francisco International Airport');
console.log('- Waypoints: Google HQ, Apple Park');
console.log('- Destination: Apple Infinite Loop');

// Example output:
// https://www.google.com/maps/dir/?api=1&origin=San%20Francisco%20International%20Airport%2C%20CA&destination=37.3318,-122.0312&waypoints=37.422,-122.0841|37.3349,-122.009
