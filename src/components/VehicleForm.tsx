import { useForm } from '@tanstack/react-form';
import type { Vehicle } from '../types';

interface VehicleFormProps {
  vehicles: Vehicle[];
  onAddVehicle: (vehicle: Vehicle) => void;
  onRemoveVehicle: (id: string) => void;
}

// Helper function to generate unique IDs (called in event handlers, not during render)
function generateVehicleId(): string {
  return `vehicle-${Date.now()}-${Math.random().toString(36).substring(2, 11)}`;
}

export function VehicleForm({ vehicles, onAddVehicle, onRemoveVehicle }: VehicleFormProps) {
  const form = useForm({
    defaultValues: {
      name: '',
      capacity: '',
    },
    onSubmit: async ({ value }) => {
      const capacity = parseFloat(value.capacity);
      
      // Validation for positive numeric values
      if (isNaN(capacity) || capacity <= 0) {
        return;
      }

      // Create new vehicle with unique ID
      const newVehicle: Vehicle = {
        id: generateVehicleId(),
        name: value.name.trim() || undefined, // Only include name if non-empty
        capacity,
      };

      onAddVehicle(newVehicle);
      
      // Reset form after successful submission
      form.reset();
    },
  });

  return (
    <div className="space-y-5">
      <div className="bg-gradient-to-r from-green-50 to-emerald-50 rounded-lg p-4 border border-green-200">
        <p className="text-sm text-gray-700">
          Add vehicles with their weight capacity. Each vehicle will be assigned an optimized route.
        </p>
      </div>
      
      <form
        onSubmit={(e) => {
          e.preventDefault();
          e.stopPropagation();
          form.handleSubmit();
        }}
        className="bg-gray-50 rounded-lg p-5 border border-gray-200"
      >
        <div className="space-y-4">
          <form.Field name="name">
            {(field) => (
              <div>
                <label htmlFor="name" className="block text-sm font-semibold text-gray-700 mb-2">
                  Vehicle Name (optional)
                </label>
                <input
                  id="name"
                  type="text"
                  value={field.state.value}
                  onChange={(e) => field.handleChange(e.target.value)}
                  onBlur={field.handleBlur}
                  placeholder="e.g., Truck A, Van 1, Delivery Vehicle"
                  className="w-full px-4 py-3 border border-gray-300 rounded-lg shadow-sm focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-green-500 transition-all"
                />
              </div>
            )}
          </form.Field>

          <form.Field
            name="capacity"
            validators={{
              onChange: ({ value }) => {
                if (!value) {
                  return 'Capacity is required';
                }
                const num = parseFloat(value);
                if (isNaN(num)) {
                  return 'Capacity must be a number';
                }
                if (num <= 0) {
                  return 'Capacity must be a positive number';
                }
                return undefined;
              },
            }}
          >
            {(field) => (
              <div>
                <label htmlFor="capacity" className="block text-sm font-semibold text-gray-700 mb-2">
                  Vehicle Capacity (weight units)
                </label>
                <input
                  id="capacity"
                  type="number"
                  step="0.01"
                  value={field.state.value}
                  onChange={(e) => field.handleChange(e.target.value)}
                  onBlur={field.handleBlur}
                  placeholder="e.g., 1000 (maximum weight this vehicle can carry)"
                  className="w-full px-4 py-3 border border-gray-300 rounded-lg shadow-sm focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-green-500 transition-all"
                />
                {field.state.meta.errors.length > 0 && (
                  <p className="mt-2 text-sm text-red-600 flex items-center">
                    <svg className="w-4 h-4 mr-1" fill="currentColor" viewBox="0 0 20 20">
                      <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7 4a1 1 0 11-2 0 1 1 0 012 0zm-1-9a1 1 0 00-1 1v4a1 1 0 102 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
                    </svg>
                    {field.state.meta.errors[0]}
                  </p>
                )}
              </div>
            )}
          </form.Field>
        </div>

        <button
          type="submit"
          className="mt-4 w-full bg-green-600 text-white px-5 py-3 rounded-lg font-semibold hover:bg-green-700 focus:outline-none focus:ring-2 focus:ring-green-500 focus:ring-offset-2 transition-all shadow-sm hover:shadow-md"
        >
          <span className="flex items-center justify-center">
            <svg className="w-5 h-5 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6v6m0 0v6m0-6h6m-6 0H6" />
            </svg>
            Add Vehicle
          </span>
        </button>
      </form>

      {vehicles.length > 0 && (
        <div>
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-base font-bold text-gray-900 flex items-center">
              <svg className="w-5 h-5 mr-2 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
              Configured Vehicles
            </h3>
            <span className="bg-green-100 text-green-800 text-xs font-semibold px-3 py-1 rounded-full">
              {vehicles.length} {vehicles.length === 1 ? 'vehicle' : 'vehicles'}
            </span>
          </div>
          <div className="space-y-3">
            {vehicles.map((vehicle, index) => {
              // Display vehicle name if provided, otherwise use default identifier
              const displayName = vehicle.name || `Vehicle ${index + 1}`;
              
              return (
                <div
                  key={vehicle.id}
                  className="flex items-center justify-between p-4 bg-white rounded-lg border-2 border-gray-200 hover:border-green-300 transition-all shadow-sm"
                >
                  <div className="flex items-center flex-1">
                    <div className="w-10 h-10 bg-green-100 rounded-lg flex items-center justify-center mr-3">
                      <span className="text-green-700 font-bold text-sm">{index + 1}</span>
                    </div>
                    <div>
                      <p className="text-sm font-semibold text-gray-900">
                        {displayName}
                      </p>
                      <p className="text-sm text-gray-600">
                        <span className="font-medium">Capacity:</span> {vehicle.capacity} units
                      </p>
                    </div>
                  </div>
                  <button
                    onClick={() => onRemoveVehicle(vehicle.id)}
                    className="ml-4 text-red-600 hover:text-white hover:bg-red-600 focus:outline-none focus:ring-2 focus:ring-red-500 rounded-lg px-3 py-2 transition-all font-medium text-sm"
                    aria-label={`Remove vehicle ${displayName}`}
                  >
                    Remove
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
