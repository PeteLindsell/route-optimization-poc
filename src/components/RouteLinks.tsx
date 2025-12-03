import { useState } from 'react';
import type { Route, Vehicle } from '../types';
import { generateGoogleMapsUrl } from '../utils/googleMapsUrl';

interface RouteLinksProps {
  routes: Route[];
  startPoint: string;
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

export function RouteLinks({ routes, startPoint, vehicles }: RouteLinksProps) {
  const [copiedRouteId, setCopiedRouteId] = useState<string | null>(null);

  const handleCopyLink = async (route: Route) => {
    const url = generateGoogleMapsUrl(route, startPoint);
    
    try {
      await navigator.clipboard.writeText(url);
      setCopiedRouteId(route.vehicleId);
      
      // Clear the confirmation message after 2 seconds
      setTimeout(() => {
        setCopiedRouteId(null);
      }, 2000);
    } catch (err) {
      console.error('Failed to copy to clipboard:', err);
    }
  };

  if (routes.length === 0) {
    return null;
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center mb-2">
        <svg className="w-6 h-6 text-gray-600 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13.828 10.172a4 4 0 00-5.656 0l-4 4a4 4 0 105.656 5.656l1.102-1.101m-.758-4.899a4 4 0 005.656 0l4-4a4 4 0 00-5.656-5.656l-1.1 1.1" />
        </svg>
        <h3 className="text-xl font-bold text-gray-900">
          Google Maps Navigation Links
        </h3>
      </div>
      <p className="text-sm text-gray-600">
        Share these links with drivers for turn-by-turn navigation
      </p>
      
      <div className="space-y-3">
        {routes.map((route, index) => {
          const url = generateGoogleMapsUrl(route, startPoint);
          const isCopied = copiedRouteId === route.vehicleId;
          const vehicleName = getVehicleDisplayName(route.vehicleId, vehicles, index);
          
          return (
            <div
              key={route.vehicleId}
              className="border-2 border-gray-200 rounded-xl p-5 hover:border-blue-300 hover:shadow-md transition-all bg-white"
            >
              <div className="flex items-start justify-between gap-4 mb-3">
                <div className="flex items-center flex-1">
                  <div className="w-10 h-10 bg-blue-100 rounded-lg flex items-center justify-center mr-3">
                    <span className="text-blue-700 font-bold text-sm">{index + 1}</span>
                  </div>
                  <div>
                    <h4 className="font-bold text-gray-900 text-base">
                      {vehicleName}
                    </h4>
                    <p className="text-sm text-gray-600">
                      {route.stops.length} stop{route.stops.length !== 1 ? 's' : ''}
                    </p>
                  </div>
                </div>
                
                <button
                  onClick={() => handleCopyLink(route)}
                  className={`flex-shrink-0 px-5 py-2.5 rounded-lg font-semibold text-sm transition-all shadow-sm ${
                    isCopied
                      ? 'bg-green-100 text-green-800 border-2 border-green-300'
                      : 'bg-blue-600 text-white hover:bg-blue-700 hover:shadow-md'
                  }`}
                  disabled={isCopied}
                >
                  {isCopied ? (
                    <span className="flex items-center gap-2">
                      <svg
                        className="h-5 w-5"
                        xmlns="http://www.w3.org/2000/svg"
                        viewBox="0 0 20 20"
                        fill="currentColor"
                      >
                        <path
                          fillRule="evenodd"
                          d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z"
                          clipRule="evenodd"
                        />
                      </svg>
                      Copied!
                    </span>
                  ) : (
                    <span className="flex items-center gap-2">
                      <svg
                        className="h-5 w-5"
                        xmlns="http://www.w3.org/2000/svg"
                        viewBox="0 0 20 20"
                        fill="currentColor"
                      >
                        <path d="M8 3a1 1 0 011-1h2a1 1 0 110 2H9a1 1 0 01-1-1z" />
                        <path d="M6 3a2 2 0 00-2 2v11a2 2 0 002 2h8a2 2 0 002-2V5a2 2 0 00-2-2 3 3 0 01-3 3H9a3 3 0 01-3-3z" />
                      </svg>
                      Copy Link
                    </span>
                  )}
                </button>
              </div>
              
              <div className="bg-gray-50 rounded-lg p-3 border border-gray-200">
                <a
                  href={url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-xs text-blue-600 hover:text-blue-800 hover:underline break-all font-mono"
                >
                  {url}
                </a>
              </div>
              
              {isCopied && (
                <div className="mt-3 text-sm text-green-700 bg-green-50 rounded-lg px-4 py-2 flex items-center border border-green-200">
                  <svg className="w-5 h-5 mr-2" fill="currentColor" viewBox="0 0 20 20">
                    <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                  </svg>
                  Link copied to clipboard!
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
