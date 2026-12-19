# Design Document

## Overview

The Route Optimization POC is a client-side React application that provides an interface for configuring delivery vehicles, stops, and leveraging the Google Route Optimization API (Fleet Routing API) to generate optimized routes. The application is built as a static site using Vite, React, TanStack Form, and Tailwind CSS, deployable to Cloudflare Pages without backend infrastructure.

The application follows a single-page architecture where users input their API key, configure vehicles with capacities, define a start point, add delivery stops with weights and durations, request optimization, and view results on an interactive map with copyable Google Maps links.

## Architecture

### High-Level Architecture

```
┌─────────────────────────────────────────────────────────┐
│                    React Application                    │
│  ┌────────────────────────────────────────────────────┐ │
│  │           Configuration Form Component             │ │
│  │  - API Key Input                                   │ │
│  │  - Vehicle Management (TanStack Form)              │ │
│  │  - Start Point Input                               │ │
│  │  - Delivery Stops Management (TanStack Form)       │ │
│  └────────────────────────────────────────────────────┘ │
│  ┌────────────────────────────────────────────────────┐ │
│  │         Route Optimization Service                 │ │
│  │  - API Request Builder                             │ │
│  │  - Response Parser                                 │ │
│  └────────────────────────────────────────────────────┘ │
│  ┌────────────────────────────────────────────────────┐ │
│  │           Map Display Component                    │ │
│  │  - Route Visualization                             │ │
│  │  - Google Maps Integration                         │ │
│  └────────────────────────────────────────────────────┘ │
│  ┌────────────────────────────────────────────────────┐ │
│  │         Route Links Component                      │ │
│  │  - Google Maps URL Generator                       │ │
│  │  - Clipboard Copy Functionality                    │ │
│  └────────────────────────────────────────────────────┘ │
└─────────────────────────────────────────────────────────┘
                          │
                          ▼
        ┌──────────────────────────────────────┐
        │  Google Route Optimization API       │
        │  (Fleet Routing API)                 │
        └──────────────────────────────────────┘
```

### Technology Stack

- **Build Tool**: Vite (fast development and optimized production builds)
- **UI Framework**: React 18+ with hooks
- **Form Management**: TanStack Form for type-safe form handling
- **Styling**: Tailwind CSS for utility-first styling
- **Map Display**: Google Maps JavaScript API or Leaflet with Google Maps tiles
- **HTTP Client**: Fetch API for Google Route Optimization API calls
- **Deployment**: Cloudflare Pages (static hosting)

## Components and Interfaces

### 1. App Component

Main application container that orchestrates all child components and manages global state.

**State:**
- `apiKey: string` - User's Google API key
- `vehicles: Vehicle[]` - Array of configured vehicles
- `startPoint: string` - Starting address for all routes
- `deliveryStops: DeliveryStop[]` - Array of delivery locations
- `optimizedRoutes: Route[] | null` - Optimization results
- `isLoading: boolean` - Loading state during API calls
- `error: string | null` - Error messages

**Local Storage Integration:**
- Automatically persists form data (vehicles, stops, start point, API key) to localStorage on changes
- Restores data from localStorage on component mount
- Uses debouncing to avoid excessive storage writes

### 2. ApiKeyInput Component

Handles API key input with masked display.

**Props:**
- `value: string`
- `onChange: (key: string) => void`

**Features:**
- Password-style input masking
- Validation indicator
- Persistent storage consideration (localStorage with user consent)

### 3. VehicleForm Component

Manages vehicle configuration using TanStack Form.

**Form Fields:**
- `name: string` - Optional vehicle name for identification
- `capacity: number` - Vehicle weight capacity

**Features:**
- Add/remove vehicles
- Edit existing vehicles inline or via modal
- Validation for positive numeric capacity
- List display of all vehicles with name, capacity, and edit/delete actions
- Default vehicle identifier when name is not provided

### 4. StartPointInput Component

Simple text input for the common starting address.

**Props:**
- `value: string`
- `onChange: (address: string) => void`

**Features:**
- Required field validation
- Optional: Google Places Autocomplete integration

### 5. DeliveryStopsForm Component

Manages delivery stop configuration using TanStack Form.

**Form Fields:**
- `address: string` - Delivery location
- `weight: number` - Package weight
- `duration: number` - Stop duration in minutes

**Features:**
- Add/remove stops
- Edit existing stops inline or via modal
- Validation for required fields and positive numbers
- List display with address, weight, duration, and edit/delete actions
- Cancel editing to restore original values
- CSV import of delivery stops using a header row of `address`, `weight`, and `duration`
- Successful imports append to the existing stop list
- Any invalid row, missing header, or parse failure rejects the whole file and leaves existing stops unchanged
- Visible example of the expected CSV import format, including quoted addresses that contain commas
- Downloadable example CSV at `/example-delivery-stops.csv`
- Remove all stops action that clears the delivery stops list

### 6. GeocodingService

Service module for address geocoding with caching.

**Functions:**

```typescript
interface GeocodingCache {
  [address: string]: { lat: number; lng: number };
}

async function geocodeAddress(address: string, apiKey: string): Promise<{ lat: number; lng: number }>
function getCachedGeocode(address: string): { lat: number; lng: number } | null
function cacheGeocode(address: string, coords: { lat: number; lng: number }): void
```

**Responsibilities:**
- Convert addresses to coordinates using Google Geocoding API
- Check localStorage cache before making API calls
- Store successful geocoding results in localStorage
- Handle geocoding errors without caching failures

### 7. OptimizationService

Service module for interacting with Google Route Optimization API.

**Functions:**

```typescript
interface OptimizationRequest {
  apiKey: string;
  vehicles: Vehicle[];
  startPoint: string;
  deliveryStops: DeliveryStop[];
}

interface OptimizationResponse {
  routes: Route[];
}

async function optimizeRoutes(request: OptimizationRequest): Promise<OptimizationResponse>
```

**Responsibilities:**
- Build Fleet Routing API request payload
- Make HTTP POST request to Google Route Optimization API
- Use cached geocoding results when available
- Parse response and extract route assignments
- Handle API errors and network failures

### 8. MapDisplay Component

Renders optimized routes on an interactive map.

**Props:**
- `routes: Route[]`
- `startPoint: string`

**Features:**
- Display start point marker
- Render route polylines with distinct colors per vehicle
- Show delivery stop markers with labels using vehicle names
- Zoom to fit all routes
- Optional: Route selection/highlighting

### 9. RouteLinks Component

Generates and displays a copyable Google Maps link for a single vehicle route. The link is rendered inside that vehicle's Route Details card.

**Props:**
- `route: Route`
- `startPoint: string`

**Features:**
- Generate Google Maps URL for the route
- Copy-to-clipboard functionality
- Visual confirmation on copy
- Clickable Google Maps URL

### 9a. CSV Utilities

Client-side helpers for delivery-stop import and route-detail export.

**Functions:**

```typescript
function parseDeliveryStopsCsv(csvText: string): DeliveryStop[]
function buildRouteDetailsCsv(options: {
  routes: Route[];
  vehicles: Vehicle[];
  startPoint: string;
}): string
function downloadCsv(filename: string, csvText: string): void
```

**Responsibilities:**
- Parse RFC 4180-style CSV, including quoted fields that contain commas
- Require the import headers `address`, `weight`, and `duration`
- Reject the entire import if any row is invalid
- Export one row per assigned stop with start point, vehicle name, stop sequence, address, weight, duration, arrival time, route distance, route duration, and the vehicle Google Maps link

### 10. LocalStorage Service

Utility module for managing persistent data.

**Functions:**

```typescript
function saveFormData(data: FormData): void
function loadFormData(): FormData | null
function saveGeocodingCache(cache: GeocodingCache): void
function loadGeocodingCache(): GeocodingCache
```

**Responsibilities:**
- Serialize and store form data in localStorage
- Deserialize and restore form data on load
- Manage geocoding cache separately from form data
- Handle localStorage errors gracefully

## Data Models

### Vehicle

```typescript
interface Vehicle {
  id: string;
  name?: string; // Optional vehicle name for identification
  capacity: number; // Weight capacity in units
}
```

### DeliveryStop

```typescript
interface DeliveryStop {
  id: string;
  address: string;
  weight: number; // Package weight in units
  duration: number; // Stop duration in minutes
}
```

### Route

```typescript
interface Route {
  vehicleId: string;
  stops: RouteStop[];
  totalDistance: number; // meters
  totalDuration: number; // seconds
}

interface RouteStop {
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
```

### Google Route Optimization API Request

```typescript
interface FleetRoutingRequest {
  model: {
    shipments: Shipment[];
    vehicles: FleetVehicle[];
    globalStartTime: string;
    globalEndTime: string;
  };
}

interface Shipment {
  deliveries: [{
    arrivalLocation: { latitude: number; longitude: number };
    duration: string; // e.g., "300s"
    timeWindows?: TimeWindow[];
  }];
  loadDemands: {
    [key: string]: { amount: string };
  };
}

interface FleetVehicle {
  startLocation: { latitude: number; longitude: number };
  endLocation: { latitude: number; longitude: number };
  loadLimits: {
    [key: string]: { maxLoad: number };
  };
}
```


## Correctness Properties

*A property is a characteristic or behavior that should hold true across all valid executions of a system—essentially, a formal statement about what the system should do. Properties serve as the bridge between human-readable specifications and machine-verifiable correctness guarantees.*

### Property 1: Vehicle addition grows list

*For any* valid positive capacity value, adding a vehicle to the vehicle list should result in the list length increasing by one and the new vehicle having the specified capacity.
**Validates: Requirements 1.1, 1.2**

### Property 2: Invalid vehicle capacity rejection

*For any* non-positive numeric value or non-numeric input, attempting to add a vehicle with that capacity should be rejected and the vehicle list should remain unchanged.
**Validates: Requirements 1.5**

### Property 3: Vehicle removal shrinks list

*For any* vehicle list and any vehicle in that list, removing the vehicle should result in a list that is one element shorter and does not contain that vehicle.
**Validates: Requirements 1.3**

### Property 4: Vehicle list display completeness

*For any* list of vehicles, the rendered output should contain all vehicle identifiers and their corresponding capacity values.
**Validates: Requirements 1.4**

### Property 5: Start point storage

*For any* non-empty string entered as a start point address, the application should store and retrieve that exact string.
**Validates: Requirements 2.1**

### Property 6: Empty start point rejection

*For any* string composed entirely of whitespace or empty string, submitting it as a start point should be rejected with a validation error.
**Validates: Requirements 2.2**

### Property 7: Start point propagation to all vehicles

*For any* configured start point and any set of vehicles, the API request payload should contain that start point as the origin location for every vehicle.
**Validates: Requirements 2.3**

### Property 8: Delivery stop addition completeness

*For any* valid delivery stop with address, weight, and duration, adding it to the stops list should result in the list growing by one and the new stop containing all three fields with their specified values.
**Validates: Requirements 3.1**

### Property 9: Positive numeric validation for weights and durations

*For any* positive numeric value, it should be accepted as valid for both weight and duration fields; for any non-positive value, it should be rejected.
**Validates: Requirements 3.2, 3.3**

### Property 10: Delivery stop removal

*For any* delivery stops list and any stop in that list, removing the stop should result in a list that is one element shorter and does not contain that stop.
**Validates: Requirements 3.4**

### Property 11: Incomplete stop rejection

*For any* delivery stop with one or more missing required fields (address, weight, or duration), attempting to add it should be rejected with validation errors.
**Validates: Requirements 3.5**

### Property 12: Delivery stops display completeness

*For any* list of delivery stops, the rendered output should contain all stop addresses, weights, and durations.
**Validates: Requirements 3.6**

### Property 13: API key storage and retrieval

*For any* string entered as an API key, the application should store it and include it in subsequent API requests.
**Validates: Requirements 4.1, 4.4**

### Property 14: API key masking

*For any* API key string, the input field should display masked characters rather than the plaintext key.
**Validates: Requirements 4.3**

### Property 15: Optimization request payload completeness

*For any* valid configuration of vehicles, start point, and delivery stops, the API request payload should contain all vehicle capacities, the start point location, and all delivery stop details.
**Validates: Requirements 5.1**

### Property 16: API response parsing

*For any* valid Google Route Optimization API response, the application should correctly parse and extract all route assignments with their stops and metadata.
**Validates: Requirements 5.2**

### Property 17: Loading state during optimization

*For any* optimization request, while the API call is in progress, the application should display a loading indicator.
**Validates: Requirements 5.4**

### Property 18: Route display completeness

*For any* set of optimized routes, the map should render all routes with the start point and all delivery stops for each vehicle.
**Validates: Requirements 6.1, 6.3**

### Property 19: Distinct route visualization

*For any* set of routes with multiple vehicles, each route should have a unique visual identifier (color or marker style) to distinguish it from other routes.
**Validates: Requirements 6.2**

### Property 20: Multiple routes simultaneous rendering

*For any* number of routes, all routes should be rendered on the map simultaneously.
**Validates: Requirements 6.4**

### Property 21: Google Maps URL generation

*For any* route with a start point and delivery stops, the generated Google Maps URL should contain all waypoints in the correct sequence.
**Validates: Requirements 7.1, 7.4**

### Property 22: Clipboard copy functionality

*For any* route, clicking the copy button should invoke the clipboard API with the correct Google Maps URL.
**Validates: Requirements 7.2**

### Property 23: Copy confirmation feedback

*For any* successful clipboard copy operation, the application should display a confirmation message or visual indicator.
**Validates: Requirements 7.3**

### Property 24: Form data persistence

*For any* valid form data (vehicles, stops, start point, API key), saving it to localStorage and then loading it should return the same data.
**Validates: Requirements 9.1, 9.2**

### Property 25: Form data update persistence

*For any* existing form data in localStorage, updating any field should result in the localStorage containing the updated value.
**Validates: Requirements 9.3**

### Property 26: Geocoding cache storage

*For any* address and its geocoded coordinates, caching the result should store it in localStorage with the address as the key, and retrieving it should return the same coordinates.
**Validates: Requirements 10.1**

### Property 27: Geocoding cache hit avoids API call

*For any* address that exists in the geocoding cache, geocoding it again should retrieve the cached result without making an API call.
**Validates: Requirements 10.2**

### Property 28: Cached geocoding used in optimization

*For any* optimization request where addresses are already cached, the request should use the cached coordinates.
**Validates: Requirements 10.3**

### Property 29: Delivery stop edit display

*For any* delivery stop, triggering edit mode should populate the form fields with the stop's current address, weight, and duration values.
**Validates: Requirements 11.1**

### Property 30: Delivery stop edit validation consistency

*For any* invalid modification to a delivery stop (empty address, negative weight/duration), the validation should reject it with the same rules as adding a new stop.
**Validates: Requirements 11.2**

### Property 31: Delivery stop save updates list

*For any* delivery stop and any valid modifications, saving the edited stop should result in the stops list containing the updated values.
**Validates: Requirements 11.3**

### Property 32: Delivery stop cancel restores original

*For any* delivery stop being edited, canceling the edit should restore the original values without any changes.
**Validates: Requirements 11.4**

### Property 33: Vehicle edit display

*For any* vehicle, triggering edit mode should populate the form field with the vehicle's current capacity and name values.
**Validates: Requirements 12.1**

### Property 34: Vehicle edit validation consistency

*For any* invalid modification to a vehicle (non-positive capacity), the validation should reject it with the same rules as adding a new vehicle.
**Validates: Requirements 12.2**

### Property 35: Vehicle save updates list

*For any* vehicle and any valid modifications, saving the edited vehicle should result in the vehicles list containing the updated values.
**Validates: Requirements 12.3**

### Property 36: Vehicle cancel restores original

*For any* vehicle being edited, canceling the edit should restore the original capacity and name without any changes.
**Validates: Requirements 12.4**

### Property 37: Vehicle name optional acceptance

*For any* vehicle, it should be valid to add it with or without a name field.
**Validates: Requirements 13.1**

### Property 38: Vehicle name display

*For any* vehicle with a name, the rendered output should contain both the name and capacity.
**Validates: Requirements 13.2**

### Property 39: Vehicle default identifier

*For any* vehicle without a name, the rendered output should contain a default identifier.
**Validates: Requirements 13.3**

### Property 40: Vehicle names in route display

*For any* route with a named vehicle, the route labels and map markers should include the vehicle name.
**Validates: Requirements 13.4**

### Property 41: Project ID from environment

*For any* API request requiring the Google Cloud Project ID, the request should use the value from environment variables.
**Validates: Requirements 14.3**

## Error Handling

### API Errors

1. **Authentication Errors (401)**: Display clear message indicating invalid API key
2. **Rate Limiting (429)**: Show message about API quota limits with retry suggestion
3. **Bad Request (400)**: Parse error details from API response and display specific validation issues
4. **Server Errors (500+)**: Display generic error message and suggest retry
5. **Network Errors**: Detect offline state and inform user of connectivity issues

### Validation Errors

1. **Form Validation**: Display inline error messages for invalid inputs
2. **Required Fields**: Highlight missing required fields before submission
3. **Numeric Validation**: Show specific messages for non-numeric or out-of-range values
4. **Empty Collections**: Prevent optimization request if no vehicles or stops are configured

### Geocoding Errors

1. **Invalid Addresses**: If Google API cannot geocode an address, display error with suggestion to verify address
2. **Ambiguous Addresses**: Handle cases where multiple locations match an address

## Testing Strategy

### Unit Testing

The application will use Vitest for unit testing, focusing on:

1. **Form Validation Logic**: Test validation functions for vehicles, stops, and API key
2. **URL Generation**: Test Google Maps URL builder with various route configurations
3. **API Request Builder**: Test payload construction for different input combinations
4. **Response Parser**: Test parsing of API responses including edge cases
5. **State Management**: Test state transitions during optimization workflow

### Property-Based Testing

The application will use fast-check (JavaScript property-based testing library) for property-based testing. Each property-based test should run a minimum of 100 iterations.

Each property-based test must be tagged with a comment explicitly referencing the correctness property from this design document using the format: `**Feature: route-optimization-poc, Property {number}: {property_text}**`

Property-based tests will verify:

1. **Vehicle Management Properties**: Properties 1-4 (addition, removal, validation, display)
2. **Start Point Properties**: Properties 5-7 (storage, validation, propagation)
3. **Delivery Stop Properties**: Properties 8-12 (addition, validation, removal, display)
4. **API Key Properties**: Properties 13-14 (storage, masking)
5. **Optimization Request Properties**: Property 15 (payload completeness)
6. **Response Handling Properties**: Property 16 (parsing)
7. **UI State Properties**: Property 17 (loading states)
8. **Map Display Properties**: Properties 18-20 (rendering, visualization)
9. **URL Generation Properties**: Properties 21-23 (URL structure, clipboard, feedback)
10. **Local Storage Properties**: Properties 24-25 (form data persistence, updates)
11. **Geocoding Cache Properties**: Properties 26-28 (cache storage, hits, usage)
12. **Delivery Stop Editing Properties**: Properties 29-32 (edit display, validation, save, cancel)
13. **Vehicle Editing Properties**: Properties 33-36 (edit display, validation, save, cancel)
14. **Vehicle Naming Properties**: Properties 37-40 (optional names, display, defaults, route labels)
15. **Environment Configuration Properties**: Property 41 (Project ID usage)

### Integration Testing

1. **End-to-End Workflow**: Test complete flow from configuration to route display
2. **API Integration**: Test with Google Route Optimization API (using test API key)
3. **Map Integration**: Verify map rendering with actual route data

### Manual Testing

1. **Visual Verification**: Ensure Tailwind styling renders correctly
2. **Responsive Design**: Test on different screen sizes
3. **Browser Compatibility**: Test on Chrome, Firefox, Safari
4. **Cloudflare Pages Deployment**: Verify deployed application functions correctly

## Implementation Notes

### Environment Variables

The application requires the following environment variables:

- `VITE_GOOGLE_CLOUD_PROJECT_ID`: Google Cloud Project ID for API requests

Vite exposes environment variables prefixed with `VITE_` to the client-side code via `import.meta.env`.

### Google Route Optimization API Integration

The Fleet Routing API endpoint is:
```
POST https://routeoptimization.googleapis.com/v1:optimizeRoutes
```

API key can be passed via:
- Query parameter: `?key=YOUR_API_KEY`
- Header: `X-Goog-Api-Key: YOUR_API_KEY`

### Address Geocoding

Addresses need to be converted to latitude/longitude coordinates. Options:
1. Use Google Geocoding API (requires additional API calls)
2. Let the Route Optimization API handle geocoding (if it supports address strings)
3. Use a geocoding library

For the POC, we'll use Google Geocoding API to convert addresses to coordinates before sending to Route Optimization API.

### Map Display Options

Two approaches for map display:
1. **Google Maps JavaScript API**: Native integration, requires API key, more features
2. **Leaflet + Google Maps tiles**: Open-source, lighter weight, still requires API key for tiles

For this POC, we'll use Google Maps JavaScript API for consistency with other Google services.

### State Management

Given the relatively simple state requirements, we'll use React's built-in state management (useState, useContext) rather than external libraries like Redux or Zustand.

### Local Storage Strategy

**Form Data Persistence:**
- Store vehicles, delivery stops, start point, and API key in localStorage under a single key
- Use `useEffect` hooks to sync state changes to localStorage
- Debounce storage writes to avoid excessive operations
- Load data on component mount

**Geocoding Cache:**
- Store geocoding results in a separate localStorage key
- Use address as the cache key for O(1) lookups
- Cache structure: `{ [address: string]: { lat: number, lng: number, timestamp: number } }`
- Consider cache expiration (e.g., 30 days) to handle address changes

**Error Handling:**
- Gracefully handle localStorage quota exceeded errors
- Handle missing or corrupted data with fallback to empty state
- Validate loaded data structure before using

### Form Management with TanStack Form

TanStack Form provides:
- Type-safe form state management
- Built-in validation
- Field-level and form-level error handling
- Optimized re-renders

We'll create separate form instances for:
- Vehicle configuration
- Delivery stops configuration
- API key and start point (simpler, may use plain React state)

### Deployment to Cloudflare Pages

Build configuration:
- Build command: `npm run build` (Vite)
- Build output directory: `dist`
- Node version: 18+

Environment variables: None required (API key provided by user)

### Security Considerations

1. **API Key Handling**: 
   - Never log API key to console
   - Mask in UI
   - Consider localStorage with user consent for convenience
   - Warn users about browser storage security

2. **Client-Side Limitations**:
   - API key is visible in browser network requests
   - This is acceptable for a POC but not for production
   - For production, implement backend proxy to hide API key

## Future Enhancements

1. **Address Autocomplete**: Integrate Google Places Autocomplete for address inputs
2. **Route Constraints**: Add time windows, vehicle-specific constraints
3. **Cost Optimization**: Configure optimization objectives (minimize distance vs time)
4. **Route Editing**: Allow manual adjustment of route assignments
5. **Export Functionality**: Export routes to PDF
6. **Multi-Day Planning**: Support planning across multiple days
7. **Real-Time Tracking**: Integrate with GPS tracking for live updates
8. **Backend Integration**: Add server-side API key management for production use
