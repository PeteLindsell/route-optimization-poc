import type { Route } from '../types';

/**
 * Generates a Google Maps URL for a given route with waypoints
 * 
 * @param route - The route containing stops with addresses and locations
 * @param startPoint - The starting address for the route
 * @returns A properly encoded Google Maps URL with all waypoints in sequence
 */
export function generateGoogleMapsUrl(route: Route, startPoint: string): string {
  // If there are no stops, just return a URL to the start point
  if (route.stops.length === 0) {
    const encodedStart = encodeURIComponent(startPoint);
    return `https://www.google.com/maps/dir/?api=1&origin=${encodedStart}&destination=${encodedStart}`;
  }

  // Encode the start point
  const encodedStart = encodeURIComponent(startPoint);

  // For a single stop, make it the destination
  if (route.stops.length === 1) {
    const stop = route.stops[0];
    const destination = `${stop.location.lat},${stop.location.lng}`;
    return `https://www.google.com/maps/dir/?api=1&origin=${encodedStart}&destination=${destination}`;
  }

  // For multiple stops, use all stops as waypoints and return to start
  const waypoints = route.stops.map(stop => {
    return `${stop.location.lat},${stop.location.lng}`;
  }).join('|');

  // Return to start point as destination
  const destination = encodedStart;

  // Build the Google Maps URL with all stops as waypoints
  return `https://www.google.com/maps/dir/?api=1&origin=${encodedStart}&waypoints=${waypoints}&destination=${destination}`;
}
