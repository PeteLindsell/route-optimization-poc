import { useEffect, useRef, useState } from 'react';
import type { Route, Vehicle } from '../types';

interface MapDisplayProps {
  routes: Route[];
  startPoint: string;
  apiKey: string;
  vehicles: Vehicle[];
}

// Helper function to get vehicle display name
function getVehicleDisplayName(vehicleId: string, vehicles: Vehicle[], routeIndex: number): string {
  const vehicle = vehicles.find(v => v.id === vehicleId);
  if (vehicle?.name) {
    return vehicle.name;
  }
  // Default identifier when name is not provided
  return `Vehicle ${routeIndex + 1}`;
}

// Define colors for different routes
const ROUTE_COLORS = [
  '#4285F4', // Blue
  '#EA4335', // Red
  '#FBBC04', // Yellow
  '#34A853', // Green
  '#FF6D01', // Orange
  '#46BDC6', // Cyan
  '#7BAAF7', // Light Blue
  '#F07B72', // Light Red
  '#9334E6', // Purple
  '#E91E63', // Pink
];

export function MapDisplay({ routes, startPoint, apiKey, vehicles }: MapDisplayProps) {
  const mapRef = useRef<HTMLDivElement>(null);
  const mapInstanceRef = useRef<google.maps.Map | null>(null);
  const markersRef = useRef<google.maps.Marker[]>([]);
  const polylinesRef = useRef<google.maps.Polyline[]>([]);
  const [isLoaded, setIsLoaded] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);

  // Load Google Maps API
  useEffect(() => {
    if (!apiKey) {
      setLoadError('API key is required to display the map');
      return;
    }

    // Check if this looks like a bearer token (not a valid Maps API key)
    if (apiKey.startsWith('ya29.') || apiKey.split('.').length === 3) {
      setLoadError('Google Maps requires an API key, not a bearer token. Please provide a Geocoding API Key.');
      return;
    }

    // Check if Google Maps is already loaded
    if (window.google && window.google.maps) {
      setIsLoaded(true);
      return;
    }

    // Load Google Maps script
    const script = document.createElement('script');
    script.src = `https://maps.googleapis.com/maps/api/js?key=${apiKey}&libraries=geometry`;
    script.async = true;
    script.defer = true;
    
    script.onload = () => {
      setIsLoaded(true);
    };
    
    script.onerror = () => {
      setLoadError('Failed to load Google Maps API. Please check your API key and internet connection.');
    };

    document.head.appendChild(script);

    return () => {
      // Cleanup: remove script if component unmounts
      if (script.parentNode) {
        script.parentNode.removeChild(script);
      }
    };
  }, [apiKey]);

  // Initialize map
  useEffect(() => {
    if (!isLoaded || !mapRef.current || mapInstanceRef.current) {
      return;
    }

    try {
      // Create map with default center and zoom
      const map = new google.maps.Map(mapRef.current, {
        center: { lat: 37.7749, lng: -122.4194 }, // Default to San Francisco
        zoom: 12,
        mapTypeControl: true,
        streetViewControl: false,
        fullscreenControl: true,
      });

      mapInstanceRef.current = map;
    } catch (error) {
      console.error('Error initializing map:', error);
      setLoadError('Failed to initialize map. Please refresh the page.');
    }
  }, [isLoaded]);

  // Render routes on map
  useEffect(() => {
    if (!isLoaded || !mapInstanceRef.current || routes.length === 0) {
      return;
    }

    const map = mapInstanceRef.current;

    // Clear existing markers and polylines
    markersRef.current.forEach(marker => marker.setMap(null));
    polylinesRef.current.forEach(polyline => polyline.setMap(null));
    markersRef.current = [];
    polylinesRef.current = [];

    const bounds = new google.maps.LatLngBounds();

    // Geocode the start point and render routes
    const geocoder = new google.maps.Geocoder();
    
    geocoder.geocode({ address: startPoint }, (results, status) => {
      if (status !== 'OK' || !results || results.length === 0) {
        console.error('Failed to geocode start point:', status);
        return;
      }

      const startLocation = results[0].geometry.location;
      
      // Add start point marker
      const startMarker = new google.maps.Marker({
        position: startLocation,
        map,
        title: `Start/End: ${startPoint}`,
        label: {
          text: 'S',
          color: 'white',
          fontWeight: 'bold',
        },
        icon: {
          path: google.maps.SymbolPath.CIRCLE,
          scale: 12,
          fillColor: '#000000',
          fillOpacity: 1,
          strokeColor: '#FFFFFF',
          strokeWeight: 2,
        },
      });
      markersRef.current.push(startMarker);
      bounds.extend(startLocation);
    
      // Render each route
      routes.forEach((route, routeIndex) => {
        const color = ROUTE_COLORS[routeIndex % ROUTE_COLORS.length];
        const vehicleName = getVehicleDisplayName(route.vehicleId, vehicles, routeIndex);
        
        if (route.stops.length === 0) {
          return;
        }

        // Use Directions Service to get route that follows roads
        const directionsService = new google.maps.DirectionsService();
        const directionsRenderer = new google.maps.DirectionsRenderer({
          map,
          suppressMarkers: true, // We'll add our own markers
          polylineOptions: {
            strokeColor: color,
            strokeOpacity: 0.8,
            strokeWeight: 4,
          },
        });

        // Build waypoints (all stops)
        const waypoints = route.stops.map(stop => ({
          location: new google.maps.LatLng(stop.location.lat, stop.location.lng),
          stopover: true,
        }));

        // Request directions from start to all stops and back to start
        if (waypoints.length > 0) {
          directionsService.route(
            {
              origin: startLocation,
              destination: startLocation, // Return to start
              waypoints,
              travelMode: google.maps.TravelMode.DRIVING,
            },
            (result, status) => {
              if (status === google.maps.DirectionsStatus.OK && result) {
                directionsRenderer.setDirections(result);
              } else {
                console.error(`Directions request failed for route ${routeIndex}:`, status);
              }
            }
          );
        }

        // Add markers for each delivery stop
        route.stops.forEach((stop, stopIndex) => {
          const marker = new google.maps.Marker({
            position: { lat: stop.location.lat, lng: stop.location.lng },
            map,
            title: `${vehicleName} - Stop ${stopIndex + 1}: ${stop.address}`,
            label: {
              text: `${stopIndex + 1}`,
              color: 'white',
              fontWeight: 'bold',
            },
            icon: {
              path: google.maps.SymbolPath.CIRCLE,
              scale: 10,
              fillColor: color,
              fillOpacity: 1,
              strokeColor: '#FFFFFF',
              strokeWeight: 2,
            },
          });

          markersRef.current.push(marker);
          bounds.extend(marker.getPosition()!);
        });
      });

      // Auto-zoom to fit all routes
      if (markersRef.current.length > 0) {
        map.fitBounds(bounds);
        
        // Add some padding
        google.maps.event.addListenerOnce(map, 'bounds_changed', () => {
          const currentZoom = map.getZoom();
          if (currentZoom && currentZoom > 15) {
            map.setZoom(15);
          }
        });
      }
    });
  }, [isLoaded, routes, startPoint, vehicles]);

  if (loadError) {
    return (
      <div className="bg-red-50 border border-red-200 rounded-lg p-4">
        <div className="flex items-start">
          <svg
            className="h-5 w-5 text-red-400 mt-0.5 mr-3"
            xmlns="http://www.w3.org/2000/svg"
            viewBox="0 0 20 20"
            fill="currentColor"
          >
            <path
              fillRule="evenodd"
              d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z"
              clipRule="evenodd"
            />
          </svg>
          <div>
            <h3 className="text-sm font-semibold text-red-800">Map Error</h3>
            <p className="text-sm text-red-700 mt-1">{loadError}</p>
          </div>
        </div>
      </div>
    );
  }

  if (!isLoaded) {
    return (
      <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
        <div className="flex items-center">
          <svg
            className="animate-spin h-5 w-5 text-blue-600 mr-3"
            xmlns="http://www.w3.org/2000/svg"
            fill="none"
            viewBox="0 0 24 24"
          >
            <circle
              className="opacity-25"
              cx="12"
              cy="12"
              r="10"
              stroke="currentColor"
              strokeWidth="4"
            ></circle>
            <path
              className="opacity-75"
              fill="currentColor"
              d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
            ></path>
          </svg>
          <p className="text-sm text-blue-700">Loading map...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div
        ref={mapRef}
        className="w-full h-[600px] rounded-lg border border-gray-300 shadow-sm"
      />
      
      {routes.length > 1 && (
        <div className="bg-gray-50 border border-gray-200 rounded-lg p-4">
          <h4 className="text-sm font-semibold text-gray-700 mb-2">Route Legend</h4>
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-2">
            {routes.map((route, index) => {
              const vehicleName = getVehicleDisplayName(route.vehicleId, vehicles, index);
              return (
                <div key={index} className="flex items-center space-x-2">
                  <div
                    className="w-4 h-4 rounded-full border-2 border-white shadow"
                    style={{ backgroundColor: ROUTE_COLORS[index % ROUTE_COLORS.length] }}
                  />
                  <span className="text-sm text-gray-700">{vehicleName}</span>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
