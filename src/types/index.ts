// Core data types for the Route Optimization application

export interface Vehicle {
  id: string;
  name?: string; // Optional vehicle name for identification
  capacity: number; // Weight capacity in units
}

export interface DeliveryStop {
  id: string;
  address: string;
  weight: number; // Package weight in units
  duration: number; // Stop duration in minutes
}

export interface RouteStop {
  address: string;
  arrivalTime?: string;
  departureTime?: string;
  weight?: number;
  duration?: number;
  location: {
    lat: number;
    lng: number;
  };
}

export interface Route {
  vehicleId: string;
  stops: RouteStop[];
  totalDistance: number; // meters
  totalDuration: number; // seconds
}

// Google Route Optimization API types

export interface TimeWindow {
  startTime: string;
  endTime: string;
}

export interface Location {
  latitude: number;
  longitude: number;
}

export interface Shipment {
  deliveries: [{
    arrivalLocation: Location;
    duration: string; // e.g., "300s"
    timeWindows?: TimeWindow[];
  }];
  loadDemands: {
    [key: string]: { amount: string };
  };
}

export interface FleetVehicle {
  startLocation: Location;
  endLocation: Location;
  loadLimits: {
    [key: string]: { maxLoad: number };
  };
}

export interface FleetRoutingRequest {
  model: {
    shipments: Shipment[];
    vehicles: FleetVehicle[];
    globalStartTime: string;
    globalEndTime: string;
  };
  searchMode?: 'RETURN_FAST' | 'CONSUME_ALL_AVAILABLE_TIME';
}

export interface RouteSegment {
  arrivalTime?: string;
  departureTime?: string;
  travelDuration?: string;
  travelDistanceMeters?: number;
}

export interface OptimizedRoute {
  vehicleIndex?: number;
  vehicleStartTime?: string;
  vehicleEndTime?: string;
  visits?: Array<{
    shipmentIndex?: number;
    startTime?: string;
    arrivalTime?: string;
    departureTime?: string;
    detour?: string;
  }>;
  transitions?: RouteSegment[];
  routeTotalCost?: number;
  routePolyline?: {
    points: string;
  };
}

export interface FleetRoutingResponse {
  routes: OptimizedRoute[];
  requestLabel?: string;
  skippedShipments?: Array<{
    index: number;
    label?: string;
    reasons?: Array<{
      code: string;
      displayName?: string;
    }>;
  }>;
  validationErrors?: Array<{
    code: number;
    displayName?: string;
    fields?: Array<{
      name: string;
      value?: string;
    }>;
  }>;
  metrics?: {
    aggregatedRouteMetrics?: {
      performedShipmentCount?: number;
      travelDuration?: string;
      travelDistanceMeters?: number;
    };
  };
}
