// Route optimization service for Google Fleet Routing API

import { geocodeAddress } from './geocoding';
import type {
  Vehicle,
  DeliveryStop,
  Route,
  RouteStop,
  FleetRoutingRequest,
  FleetRoutingResponse,
} from '../types';

/**
 * Error thrown when optimization fails
 */
export class OptimizationError extends Error {
  public readonly code?: string;
  
  constructor(message: string, code?: string) {
    super(message);
    this.name = 'OptimizationError';
    this.code = code;
  }
}

/**
 * Request parameters for route optimization
 */
export interface OptimizationRequest {
  apiKey: string;
  projectId?: string; // Required when using bearer token
  geocodingApiKey?: string; // Optional separate API key for geocoding
  vehicles: Vehicle[];
  startPoint: string;
  deliveryStops: DeliveryStop[];
}

/**
 * Response from route optimization
 */
export interface OptimizationResponse {
  routes: Route[];
}

/**
 * Build the Fleet Routing API request payload
 * Geocodes all addresses and converts to API format
 * 
 * @param vehicles - Array of vehicles with capacities
 * @param startPoint - Starting address for all vehicles
 * @param deliveryStops - Array of delivery stops
 * @param apiKey - Google API key for geocoding
 * @returns Fleet Routing API request payload
 */
export async function buildOptimizationPayload(
  vehicles: Vehicle[],
  startPoint: string,
  deliveryStops: DeliveryStop[],
  apiKey: string,
  geocodingApiKey?: string
): Promise<FleetRoutingRequest> {
  // Use separate geocoding API key if provided, otherwise use the main key
  const geocodingKey = geocodingApiKey || apiKey;
  
  // Geocode the start point
  const startLocation = await geocodeAddress(startPoint, geocodingKey);

  // Geocode all delivery stop addresses
  const stopAddresses = deliveryStops.map(stop => stop.address);
  const stopLocations = await Promise.all(
    stopAddresses.map(address => geocodeAddress(address, geocodingKey))
  );

  // Build shipments array (one per delivery stop)
  const shipments = deliveryStops.map((stop, index) => ({
    deliveries: [{
      arrivalLocation: stopLocations[index],
      duration: `${stop.duration * 60}s`, // Convert minutes to seconds
    }] as [{
      arrivalLocation: typeof stopLocations[number];
      duration: string;
    }],
    loadDemands: {
      weight: { amount: stop.weight.toString() },
    },
  }));

  // Build vehicles array with cost parameters
  const fleetVehicles = vehicles.map((vehicle) => ({
    startLocation,
    endLocation: startLocation, // Return to start point
    loadLimits: {
      weight: { maxLoad: vehicle.capacity },
    },
    // Add cost parameters to enable optimization
    costPerKilometer: 1.0, // Cost per kilometer traveled
    costPerHour: 1.0, // Cost per hour of travel time
  }));

  // Set time window for the day (24 hours from now)
  // Note: Google Route Optimization API requires timestamps without milliseconds
  const now = new Date();
  const globalStartTime = now.toISOString().split('.')[0] + 'Z'; // Remove milliseconds
  const endTime = new Date(now.getTime() + 24 * 60 * 60 * 1000);
  const globalEndTime = endTime.toISOString().split('.')[0] + 'Z'; // Remove milliseconds

  return {
    model: {
      shipments,
      vehicles: fleetVehicles,
      globalStartTime,
      globalEndTime,
    },
    // Use RETURN_FAST for quicker results (good for POC)
    searchMode: 'RETURN_FAST',
  };
}

/**
 * Send optimization request to Cloudflare Pages Function
 * The function handles OAuth token generation and calls Google Route Optimization API
 * 
 * @param payload - Fleet Routing API request payload
 * @returns Raw API response
 * @throws OptimizationError if the request fails
 */
export async function sendOptimizationRequest(
  payload: FleetRoutingRequest
): Promise<FleetRoutingResponse> {
  // Call Cloudflare Pages Function instead of Google API directly
  const url = '/api/optimize';

  try {
    const response = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(payload),
    });

    if (!response.ok) {
      // Try to parse error details from response
      let errorMessage = 'Optimization request failed';
      try {
        const errorData = await response.json();
        errorMessage = errorData.error || errorData.message || errorMessage;
        
        // Handle specific error cases
        if (response.status === 401 || response.status === 403) {
          throw new OptimizationError(
            'Authentication failed. Please contact the administrator.',
            'AUTH_ERROR'
          );
        }

        if (response.status === 429) {
          throw new OptimizationError(
            'Rate limit exceeded. Please try again later.',
            'RATE_LIMIT'
          );
        }

        if (response.status === 400) {
          throw new OptimizationError(
            `Invalid request: ${errorMessage}`,
            'BAD_REQUEST'
          );
        }

        if (response.status >= 500) {
          throw new OptimizationError(
            'Server error. Please try again later.',
            'SERVER_ERROR'
          );
        }
      } catch (parseError) {
        // If we can't parse the error, use the status text
        errorMessage = `HTTP ${response.status}: ${response.statusText}`;
      }

      throw new OptimizationError(errorMessage, 'HTTP_ERROR');
    }

    const data: FleetRoutingResponse = await response.json();
    return data;
  } catch (error) {
    if (error instanceof OptimizationError) {
      throw error;
    }

    // Handle network errors
    if (error instanceof TypeError && error.message.includes('fetch')) {
      throw new OptimizationError(
        'Network error: Unable to connect to optimization service. Please check your internet connection.',
        'NETWORK_ERROR'
      );
    }

    // Handle other unexpected errors
    throw new OptimizationError(
      `Unexpected error during optimization: ${error instanceof Error ? error.message : String(error)}`,
      'UNKNOWN_ERROR'
    );
  }
}

/**
 * Parse the Fleet Routing API response and convert to application Route model
 * 
 * @param response - Fleet Routing API response
 * @param vehicles - Original vehicle array for mapping vehicle IDs
 * @param deliveryStops - Original delivery stops for mapping addresses
 * @param geocodedLocations - Map of delivery stop addresses to their geocoded locations
 * @returns Array of Route objects
 * @throws OptimizationError if parsing fails or response contains errors
 */
export function parseOptimizationResponse(
  response: FleetRoutingResponse,
  vehicles: Vehicle[],
  deliveryStops: DeliveryStop[],
  geocodedLocations: Map<string, { lat: number; lng: number }>
): Route[] {
  // Check for validation errors
  if (response.validationErrors && response.validationErrors.length > 0) {
    const errorMessages = response.validationErrors
      .map(err => err.displayName || `Error code ${err.code}`)
      .join(', ');
    throw new OptimizationError(
      `Validation errors: ${errorMessages}`,
      'VALIDATION_ERROR'
    );
  }

  // Check for skipped shipments
  if (response.skippedShipments && response.skippedShipments.length > 0) {
    const skippedCount = response.skippedShipments.length;
    const reasons = response.skippedShipments
      .map(s => s.reasons?.map(r => r.displayName || r.code).join(', '))
      .filter(Boolean)
      .join('; ');
    
    console.warn(`Warning: ${skippedCount} shipment(s) could not be assigned. Reasons: ${reasons}`);
  }

  // Parse routes
  if (!response.routes || response.routes.length === 0) {
    throw new OptimizationError(
      'No routes returned from optimization. Please check your configuration.',
      'NO_ROUTES'
    );
  }

  const routes: Route[] = response.routes
    .map((apiRoute, routeIndex) => {
      // If vehicleIndex is undefined, use the route index
      const vehicleIndex = apiRoute.vehicleIndex !== undefined ? apiRoute.vehicleIndex : routeIndex;
      const vehicleId = vehicles[vehicleIndex]?.id || `vehicle-${vehicleIndex}`;
    
    // Extract stops from visits
    const stops: RouteStop[] = [];
    
    if (apiRoute.visits && apiRoute.visits.length > 0) {
      // Track which shipment indices we've seen
      const seenIndices = new Set<number>();
      
      apiRoute.visits.forEach((visit) => {
        if (visit.shipmentIndex !== undefined) {
          seenIndices.add(visit.shipmentIndex);
        }
      });
      
      // Find missing shipment index (if any)
      let missingIndex: number | undefined;
      for (let i = 0; i < deliveryStops.length; i++) {
        if (!seenIndices.has(i)) {
          missingIndex = i;
          break;
        }
      }
      
      apiRoute.visits.forEach((visit) => {
        // If shipmentIndex is undefined, use the missing index
        const shipmentIndex = visit.shipmentIndex !== undefined ? visit.shipmentIndex : missingIndex;
        
        if (shipmentIndex !== undefined) {
          const deliveryStop = deliveryStops[shipmentIndex];
          
          if (deliveryStop) {
            // Get the geocoded location for this stop
            const location = geocodedLocations.get(deliveryStop.address) || { lat: 0, lng: 0 };
            
            stops.push({
              address: deliveryStop.address,
              arrivalTime: visit.startTime,
              departureTime: visit.startTime, // Use startTime as departure isn't provided
              weight: deliveryStop.weight,
              duration: deliveryStop.duration,
              location,
            });
          }
        }
      });
    }

    // Calculate total distance and duration from transitions
    let totalDistance = 0;
    let totalDuration = 0;

    if (apiRoute.transitions && apiRoute.transitions.length > 0) {
      apiRoute.transitions.forEach(transition => {
        if (transition.travelDistanceMeters) {
          totalDistance += transition.travelDistanceMeters;
        }
        if (transition.travelDuration) {
          // Parse duration string like "123s" to seconds
          const durationMatch = transition.travelDuration.match(/(\d+)s/);
          if (durationMatch) {
            totalDuration += parseInt(durationMatch[1], 10);
          }
        }
      });
    }

      return {
        vehicleId,
        stops,
        totalDistance,
        totalDuration,
      };
    });

  return routes;
}

/**
 * Main optimization function that orchestrates the entire process
 * 
 * @param request - Optimization request with vehicles, stops, and API key (for geocoding)
 * @returns Optimization response with parsed routes
 * @throws OptimizationError if any step fails
 */
export async function optimizeRoutes(
  request: OptimizationRequest
): Promise<OptimizationResponse> {
  const { geocodingApiKey, vehicles, startPoint, deliveryStops } = request;

  // Validate inputs
  if (!geocodingApiKey || geocodingApiKey.trim().length === 0) {
    throw new OptimizationError('Google Maps API key is required for geocoding');
  }

  if (!vehicles || vehicles.length === 0) {
    throw new OptimizationError('At least one vehicle is required');
  }

  if (!startPoint || startPoint.trim().length === 0) {
    throw new OptimizationError('Start point is required');
  }

  if (!deliveryStops || deliveryStops.length === 0) {
    throw new OptimizationError('At least one delivery stop is required');
  }

  // Build the API payload (includes geocoding using user's Maps API key)
  const payload = await buildOptimizationPayload(
    vehicles,
    startPoint,
    deliveryStops,
    geocodingApiKey,
    geocodingApiKey
  );

  // Create a map of addresses to geocoded locations for parsing
  const geocodedLocations = new Map<string, { lat: number; lng: number }>();
  
  for (const stop of deliveryStops) {
    const location = await geocodeAddress(stop.address, geocodingApiKey);
    geocodedLocations.set(stop.address, {
      lat: location.latitude,
      lng: location.longitude,
    });
  }

  // Send the request to Cloudflare Pages Function
  // (which handles OAuth token generation server-side)
  const response = await sendOptimizationRequest(payload);

  // Parse the response
  const routes = parseOptimizationResponse(response, vehicles, deliveryStops, geocodedLocations);

  return { routes };
}
