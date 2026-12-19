import { useState, useEffect, useCallback, useRef } from 'react';
import { ApiKeyInput } from './components/ApiKeyInput';
import { VehicleForm } from './components/VehicleForm';
import { StartPointInput } from './components/StartPointInput';
import { DeliveryStopsForm } from './components/DeliveryStopsForm';
import { OptimizeButton } from './components/OptimizeButton';
import { RouteLinks } from './components/RouteLinks';
import { MapDisplay } from './components/MapDisplay';
import { ToastContainer } from './components/Toast';
import { LoadingOverlay } from './components/LoadingSpinner';
import { optimizeRoutes, OptimizationError } from './services/optimization';
import { GeocodingError } from './services/geocoding';
import { useToast } from './hooks/useToast';
import { saveFormData, loadFormData } from './services/localStorage';
import { buildRouteDetailsCsv, downloadCsv } from './utils/csv';
import type { Vehicle, DeliveryStop, Route } from './types';

function App() {
  // Check if running in development mode
  const isDevelopment = import.meta.env.DEV;
  
  // Google Maps API key for geocoding and map display (user-provided)
  const [mapsApiKey, setMapsApiKey] = useState('');
  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [startPoint, setStartPoint] = useState('');
  const [deliveryStops, setDeliveryStops] = useState<DeliveryStop[]>([]);
  const [optimizedRoutes, setOptimizedRoutes] = useState<Route[] | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const { toasts, removeToast, success, error: showError } = useToast();
  
  // Track if initial load is complete to avoid saving during load
  const isInitialLoadRef = useRef(true);
  
  // Debounce timer ref
  const saveTimerRef = useRef<number | null>(null);

  // Load form data from localStorage on mount
  useEffect(() => {
    const savedData = loadFormData();
    if (savedData) {
      setMapsApiKey(savedData.apiKey); // Reuse the apiKey field for Maps API key
      setVehicles(savedData.vehicles);
      setStartPoint(savedData.startPoint);
      setDeliveryStops(savedData.deliveryStops);
    }
    // Mark initial load as complete
    isInitialLoadRef.current = false;
  }, []);

  // Save form data to localStorage with debouncing
  const saveToLocalStorage = useCallback(() => {
    // Don't save during initial load
    if (isInitialLoadRef.current) {
      return;
    }

    // Clear existing timer
    if (saveTimerRef.current !== null) {
      window.clearTimeout(saveTimerRef.current);
    }

    // Set new timer to save after 500ms of inactivity
    saveTimerRef.current = window.setTimeout(() => {
      try {
        saveFormData({
          apiKey: mapsApiKey, // Save Maps API key
          projectId: '', // No longer needed
          geocodingApiKey: '', // No longer needed
          vehicles,
          startPoint,
          deliveryStops,
        });
      } catch (error) {
        if (error instanceof Error) {
          showError(error.message);
        }
      }
    }, 500);
  }, [mapsApiKey, vehicles, startPoint, deliveryStops, showError]);

  // Trigger save whenever form data changes
  useEffect(() => {
    saveToLocalStorage();
    
    // Cleanup timer on unmount
    return () => {
      if (saveTimerRef.current !== null) {
        window.clearTimeout(saveTimerRef.current);
      }
    };
  }, [saveToLocalStorage]);

  const handleAddVehicle = (vehicle: Vehicle) => {
    setVehicles((prev) => [...prev, vehicle]);
  };

  const handleRemoveVehicle = (id: string) => {
    setVehicles((prev) => prev.filter((v) => v.id !== id));
  };

  const handleAddStop = (stop: DeliveryStop) => {
    setDeliveryStops((prev) => [...prev, stop]);
  };

  const handleImportStops = (stops: DeliveryStop[]) => {
    setDeliveryStops((prev) => [...prev, ...stops]);
  };

  const handleRemoveStop = (id: string) => {
    setDeliveryStops((prev) => prev.filter((s) => s.id !== id));
  };

  const handleRemoveAllStops = () => {
    setDeliveryStops([]);
  };

  const handleExportRoutes = () => {
    if (!optimizedRoutes || optimizedRoutes.length === 0) {
      return;
    }

    const csvText = buildRouteDetailsCsv({
      routes: optimizedRoutes,
      vehicles,
      startPoint,
    });
    downloadCsv('optimized-routes.csv', csvText);
    success('Route details exported to CSV.');
  };

  const handleOptimize = async () => {
    // Clear previous routes
    setOptimizedRoutes(null);
    setIsLoading(true);

    try {
      const response = await optimizeRoutes({
        apiKey: '', // No longer needed - server handles OAuth
        projectId: '', // No longer needed - server has project ID
        geocodingApiKey: mapsApiKey, // User's Maps API key for geocoding
        vehicles,
        startPoint,
        deliveryStops,
      });

      setOptimizedRoutes(response.routes);
      success(
        `Successfully optimized ${response.routes.length} route${
          response.routes.length !== 1 ? 's' : ''
        }!`
      );
    } catch (err) {
      let errorMessage = 'An unexpected error occurred during optimization';
      
      if (err instanceof GeocodingError) {
        errorMessage = `Geocoding failed: ${err.message}`;
      } else if (err instanceof OptimizationError) {
        // Check if it's a 404 (likely running locally)
        if (err.message.includes('404') || err.message.includes('Not Found')) {
          errorMessage = 
            'Route optimization endpoint not found. ' +
            'This feature requires deployment to Cloudflare Pages. ' +
            'See CLOUDFLARE-SETUP.md for deployment instructions.';
        } else {
          errorMessage = err.message;
        }
      } else if (err instanceof Error) {
        errorMessage = `Optimization failed: ${err.message}`;
      }
      
      showError(errorMessage);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <>
      <ToastContainer toasts={toasts} onRemove={removeToast} />
      {isLoading && <LoadingOverlay message="Optimizing routes..." />}
      
      <div className="min-h-screen bg-gradient-to-br from-gray-50 to-gray-100">
        <div className="container mx-auto px-4 py-6 sm:py-10 max-w-7xl">
        <header className="mb-8 sm:mb-10">
          <h1 className="text-3xl sm:text-4xl lg:text-5xl font-bold text-gray-900 tracking-tight">
            Route Optimization
          </h1>
          <p className="text-base sm:text-lg text-gray-600 mt-3 max-w-2xl">
            Configure your fleet and delivery stops to generate optimized routes using Google's Route Optimization API
          </p>
          
          {isDevelopment && (
            <div className="mt-4 bg-amber-50 border-l-4 border-amber-400 p-4 rounded-r-lg">
              <div className="flex items-start">
                <svg className="w-5 h-5 text-amber-400 mt-0.5 mr-3 flex-shrink-0" fill="currentColor" viewBox="0 0 20 20">
                  <path fillRule="evenodd" d="M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM11 13a1 1 0 11-2 0 1 1 0 012 0zm-1-8a1 1 0 00-1 1v3a1 1 0 002 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
                </svg>
                <div>
                  <h3 className="text-sm font-semibold text-amber-800">Development Mode</h3>
                  <p className="text-sm text-amber-700 mt-1">
                    Route optimization requires deployment to Cloudflare Pages. 
                    You can test the UI and geocoding features locally, but optimization will fail.
                    {' '}
                    <a 
                      href="https://github.com/yourusername/yourrepo/blob/main/CLOUDFLARE-SETUP.md" 
                      className="underline font-medium hover:text-amber-900"
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      See deployment guide
                    </a>
                  </p>
                </div>
              </div>
            </div>
          )}
        </header>

        <main>
          <div className="bg-white rounded-xl shadow-lg p-6 sm:p-8 space-y-8">
            {/* Configuration Section */}
            <div className="space-y-8">
              <section>
                <div className="flex items-center mb-4 sm:mb-5">
                  <div className="flex-shrink-0 w-8 h-8 bg-blue-100 rounded-lg flex items-center justify-center mr-3">
                    <svg className="w-5 h-5 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 7a2 2 0 012 2m4 0a6 6 0 01-7.743 5.743L11 17H9v2H7v2H4a1 1 0 01-1-1v-2.586a1 1 0 01.293-.707l5.964-5.964A6 6 0 1121 9z" />
                    </svg>
                  </div>
                  <h2 className="text-xl sm:text-2xl font-bold text-gray-900">
                    Google Maps API Key
                  </h2>
                </div>
                <div className="bg-gradient-to-r from-blue-50 to-indigo-50 rounded-lg p-4 border border-blue-200 mb-4">
                  <p className="text-sm text-gray-700">
                    Enter your Google Maps API key to use geocoding and map display features. 
                    Route optimization is handled server-side.
                  </p>
                </div>
                <ApiKeyInput value={mapsApiKey} onChange={setMapsApiKey} />
              </section>

              <section className="border-t border-gray-200 pt-8">
                <div className="flex items-center mb-4 sm:mb-5">
                  <div className="flex-shrink-0 w-8 h-8 bg-green-100 rounded-lg flex items-center justify-center mr-3">
                    <svg className="w-5 h-5 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                    </svg>
                  </div>
                  <h2 className="text-xl sm:text-2xl font-bold text-gray-900">
                    Vehicle Configuration
                  </h2>
                </div>
                <VehicleForm
                  vehicles={vehicles}
                  onAddVehicle={handleAddVehicle}
                  onRemoveVehicle={handleRemoveVehicle}
                />
              </section>

              <section className="border-t border-gray-200 pt-8">
                <div className="flex items-center mb-4 sm:mb-5">
                  <div className="flex-shrink-0 w-8 h-8 bg-purple-100 rounded-lg flex items-center justify-center mr-3">
                    <svg className="w-5 h-5 text-purple-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
                    </svg>
                  </div>
                  <h2 className="text-xl sm:text-2xl font-bold text-gray-900">
                    Start Point
                  </h2>
                </div>
                <StartPointInput value={startPoint} onChange={setStartPoint} />
              </section>

              <section className="border-t border-gray-200 pt-8">
                <div className="flex items-center mb-4 sm:mb-5">
                  <div className="flex-shrink-0 w-8 h-8 bg-orange-100 rounded-lg flex items-center justify-center mr-3">
                    <svg className="w-5 h-5 text-orange-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4" />
                    </svg>
                  </div>
                  <h2 className="text-xl sm:text-2xl font-bold text-gray-900">
                    Delivery Stops
                  </h2>
                </div>
                <DeliveryStopsForm
                  deliveryStops={deliveryStops}
                  onAddStop={handleAddStop}
                  onImportStops={handleImportStops}
                  onRemoveStop={handleRemoveStop}
                  onRemoveAllStops={handleRemoveAllStops}
                />
              </section>

              <section className="border-t border-gray-200 pt-8">
                <div className="flex items-center mb-4 sm:mb-5">
                  <div className="flex-shrink-0 w-8 h-8 bg-indigo-100 rounded-lg flex items-center justify-center mr-3">
                    <svg className="w-5 h-5 text-indigo-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
                    </svg>
                  </div>
                  <h2 className="text-xl sm:text-2xl font-bold text-gray-900">
                    Optimize Routes
                  </h2>
                </div>
                <OptimizeButton
                  apiKey={mapsApiKey}
                  vehicles={vehicles}
                  startPoint={startPoint}
                  deliveryStops={deliveryStops}
                  onOptimize={handleOptimize}
                  isLoading={isLoading}
                />
              </section>
            </div>

            {/* Results Section - Only shown after optimization */}
            {optimizedRoutes && optimizedRoutes.length > 0 && (
              <div className="mt-10 pt-10 border-t-2 border-gray-300 space-y-8">
                <div className="bg-gradient-to-r from-blue-50 to-indigo-50 rounded-xl p-6 border border-blue-200">
                  <div className="flex items-center">
                    <svg className="w-6 h-6 text-blue-600 mr-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                    </svg>
                    <h2 className="text-2xl font-bold text-gray-900">
                      Optimization Results
                    </h2>
                  </div>
                  <p className="text-gray-700 mt-2">
                    Your routes have been optimized! View the map and route details below.
                  </p>
                </div>

                <section>
                  <h3 className="text-xl font-bold text-gray-900 mb-4 flex items-center">
                    <svg className="w-6 h-6 text-gray-600 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 20l-5.447-2.724A1 1 0 013 16.382V5.618a1 1 0 011.447-.894L9 7m0 13l6-3m-6 3V7m6 10l4.553 2.276A1 1 0 0021 18.382V7.618a1 1 0 00-.553-.894L15 4m0 13V4m0 0L9 7" />
                    </svg>
                    Route Map
                  </h3>
                  <div className="rounded-lg overflow-hidden">
                    <MapDisplay
                      routes={optimizedRoutes}
                      startPoint={startPoint}
                      apiKey={mapsApiKey}
                      vehicles={vehicles}
                    />
                  </div>
                </section>

                <section>
                  <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-4">
                    <h3 className="text-xl font-bold text-gray-900 flex items-center">
                      <svg className="w-6 h-6 text-gray-600 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
                      </svg>
                      Route Details
                    </h3>
                    <button
                      type="button"
                      onClick={handleExportRoutes}
                      className="inline-flex items-center justify-center bg-blue-600 text-white px-4 py-2.5 rounded-lg font-semibold text-sm hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 transition-all shadow-sm"
                    >
                      Export CSV
                    </button>
                  </div>
                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
                    {optimizedRoutes.map((route, index) => {
                      // Get vehicle display name
                      const vehicle = vehicles.find(v => v.id === route.vehicleId);
                      const vehicleName = vehicle?.name || `Vehicle ${index + 1}`;
                      
                      return (
                        <div
                          key={index}
                          className="border-2 border-gray-200 rounded-xl p-5 hover:shadow-lg hover:border-blue-300 transition-all duration-200 bg-white"
                        >
                          <div className="flex items-center mb-3">
                            <div className="w-10 h-10 bg-blue-100 rounded-lg flex items-center justify-center mr-3">
                              <svg className="w-6 h-6 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7v8a2 2 0 002 2h6M8 7V5a2 2 0 012-2h4.586a1 1 0 01.707.293l4.414 4.414a1 1 0 01.293.707V15a2 2 0 01-2 2h-2M8 7H6a2 2 0 00-2 2v10a2 2 0 002 2h8a2 2 0 002-2v-2" />
                              </svg>
                            </div>
                            <h4 className="font-bold text-gray-900 text-lg">
                              {vehicleName}
                            </h4>
                          </div>
                        <div className="grid grid-cols-3 gap-3 mb-4">
                          <div className="bg-gray-50 rounded-lg p-3 text-center">
                            <p className="text-xs text-gray-500 font-medium mb-1">Stops</p>
                            <p className="text-lg font-bold text-gray-900">{route.stops.length}</p>
                          </div>
                          <div className="bg-gray-50 rounded-lg p-3 text-center">
                            <p className="text-xs text-gray-500 font-medium mb-1">Distance</p>
                            <p className="text-lg font-bold text-gray-900">{(route.totalDistance / 1000).toFixed(1)} km</p>
                          </div>
                          <div className="bg-gray-50 rounded-lg p-3 text-center">
                            <p className="text-xs text-gray-500 font-medium mb-1">Duration</p>
                            <p className="text-lg font-bold text-gray-900">{Math.round(route.totalDuration / 60)} min</p>
                          </div>
                        </div>
                        {route.stops.length > 0 && (
                          <div className="border-t border-gray-200 pt-4">
                            <h5 className="text-sm font-semibold text-gray-700 mb-3 flex items-center">
                              <svg className="w-4 h-4 mr-1.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                              </svg>
                              Route Sequence
                            </h5>
                            <ol className="space-y-2">
                              {route.stops.map((stop, stopIndex) => (
                                <li key={stopIndex} className="flex items-start text-sm">
                                  <span className="flex-shrink-0 w-6 h-6 bg-blue-100 text-blue-700 rounded-full flex items-center justify-center text-xs font-bold mr-2 mt-0.5">
                                    {stopIndex + 1}
                                  </span>
                                  <span className="text-gray-700 leading-6" title={stop.address}>
                                    {stop.address}
                                  </span>
                                </li>
                              ))}
                            </ol>
                          </div>
                        )}
                        <RouteLinks route={route} startPoint={startPoint} />
                      </div>
                      );
                    })}
                  </div>
                </section>
              </div>
            )}
          </div>
        </main>
        </div>
      </div>
    </>
  );
}

export default App;
