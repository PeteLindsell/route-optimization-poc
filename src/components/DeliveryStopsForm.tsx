import { useRef, useState } from 'react';
import { useForm } from '@tanstack/react-form';
import type { DeliveryStop } from '../types';
import {
  CsvImportError,
  DELIVERY_STOPS_CSV_EXAMPLE,
  parseDeliveryStopsCsv,
  toDeliveryStops,
} from '../utils/csv';

interface DeliveryStopsFormProps {
  deliveryStops: DeliveryStop[];
  onAddStop: (stop: DeliveryStop) => void;
  onImportStops: (stops: DeliveryStop[]) => void;
  onRemoveStop: (id: string) => void;
  onRemoveAllStops: () => void;
}

// Helper function to generate unique IDs (called in event handlers, not during render)
function generateStopId(): string {
  return `stop-${Date.now()}-${Math.random().toString(36).substring(2, 11)}`;
}

export function DeliveryStopsForm({
  deliveryStops,
  onAddStop,
  onImportStops,
  onRemoveStop,
  onRemoveAllStops,
}: DeliveryStopsFormProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [importError, setImportError] = useState<string | null>(null);
  const [importSuccess, setImportSuccess] = useState<string | null>(null);

  const form = useForm({
    defaultValues: {
      address: '',
      weight: '',
      duration: '',
    },
    onSubmit: async ({ value }) => {
      const weight = parseFloat(value.weight);
      const duration = parseFloat(value.duration);
      
      // Validation for required fields and positive numbers
      if (!value.address.trim() || isNaN(weight) || weight <= 0 || isNaN(duration) || duration <= 0) {
        return;
      }

      // Create new delivery stop with unique ID
      const newStop: DeliveryStop = {
        id: generateStopId(),
        address: value.address.trim(),
        weight,
        duration,
      };

      onAddStop(newStop);
      
      // Reset form after successful submission
      form.reset();
    },
  });

  const handleImportClick = () => {
    fileInputRef.current?.click();
  };

  const handleFileChange = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';

    if (!file) {
      return;
    }

    setImportError(null);
    setImportSuccess(null);

    try {
      const csvText = await file.text();
      const parsedStops = parseDeliveryStopsCsv(csvText);
      const importedStops = toDeliveryStops(parsedStops);
      onImportStops(importedStops);
      setImportSuccess(
        `Imported ${importedStops.length} delivery stop${importedStops.length === 1 ? '' : 's'}.`
      );
    } catch (error) {
      const message =
        error instanceof CsvImportError
          ? error.message
          : 'Could not read the CSV file. Please check the format and try again.';
      setImportError(message);
    }
  };

  return (
    <div className="space-y-5">
      <div className="bg-gradient-to-r from-orange-50 to-amber-50 rounded-lg p-4 border border-orange-200">
        <p className="text-sm text-gray-700">
          Add delivery locations with package weight and estimated stop duration. These will be optimally assigned to vehicles.
        </p>
      </div>

      <div className="bg-white rounded-lg p-5 border border-orange-200 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3">
          <div>
            <h3 className="text-base font-bold text-gray-900">Import stops from CSV</h3>
            <p className="text-sm text-gray-600 mt-1">
              Use a header row with <span className="font-semibold">address</span>,{' '}
              <span className="font-semibold">weight</span>, and{' '}
              <span className="font-semibold">duration</span>. Imported stops are added to the list below.
              If any row is invalid, the whole file is rejected.
            </p>
          </div>
          <div className="flex-shrink-0">
            <input
              ref={fileInputRef}
              type="file"
              accept=".csv,text/csv"
              className="hidden"
              onChange={handleFileChange}
              aria-label="Import delivery stops CSV"
            />
            <button
              type="button"
              onClick={handleImportClick}
              className="w-full sm:w-auto bg-white text-orange-700 border-2 border-orange-300 px-4 py-2.5 rounded-lg font-semibold hover:bg-orange-50 focus:outline-none focus:ring-2 focus:ring-orange-500 focus:ring-offset-2 transition-all"
            >
              Import CSV
            </button>
          </div>
        </div>

        <div>
          <p className="text-sm font-semibold text-gray-700 mb-2">Expected import format</p>
          <pre className="bg-gray-50 border border-gray-200 rounded-lg p-4 text-xs sm:text-sm text-gray-800 overflow-x-auto whitespace-pre font-mono">
            {DELIVERY_STOPS_CSV_EXAMPLE}
          </pre>
          <p className="text-xs text-gray-500 mt-2">
            Wrap addresses in quotes when they contain commas. Weight is in units and duration is in minutes.
          </p>
          <a
            href="/example-delivery-stops.csv"
            download="example-delivery-stops.csv"
            className="inline-flex items-center mt-3 text-sm font-semibold text-orange-700 hover:text-orange-800 hover:underline"
          >
            Download example CSV
          </a>
        </div>

        {importError && (
          <div className="bg-red-50 border border-red-200 rounded-lg p-4" role="alert">
            <p className="text-sm font-semibold text-red-800 mb-1">CSV import failed</p>
            <pre className="text-sm text-red-700 whitespace-pre-wrap font-sans">{importError}</pre>
          </div>
        )}

        {importSuccess && (
          <div className="bg-green-50 border border-green-200 rounded-lg p-4" role="status">
            <p className="text-sm text-green-800">{importSuccess}</p>
          </div>
        )}
      </div>
      
      <form
        onSubmit={(e) => {
          e.preventDefault();
          e.stopPropagation();
          form.handleSubmit();
        }}
        className="bg-gray-50 rounded-lg p-5 border border-gray-200 space-y-4"
      >
        <div>
          <form.Field
            name="address"
            validators={{
              onChange: ({ value }) => {
                if (!value || !value.trim()) {
                  return 'Address is required';
                }
                return undefined;
              },
            }}
          >
            {(field) => (
              <div>
                <label htmlFor="address" className="block text-sm font-semibold text-gray-700 mb-2">
                  Delivery Address
                </label>
                <input
                  id="address"
                  type="text"
                  value={field.state.value}
                  onChange={(e) => field.handleChange(e.target.value)}
                  onBlur={field.handleBlur}
                  placeholder="e.g., 123 Main St, San Francisco, CA 94102"
                  className="w-full px-4 py-3 border border-gray-300 rounded-lg shadow-sm focus:outline-none focus:ring-2 focus:ring-orange-500 focus:border-orange-500 transition-all"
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

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <form.Field
              name="weight"
              validators={{
                onChange: ({ value }) => {
                  if (!value) {
                    return 'Weight is required';
                  }
                  const num = parseFloat(value);
                  if (isNaN(num)) {
                    return 'Weight must be a number';
                  }
                  if (num <= 0) {
                    return 'Weight must be a positive number';
                  }
                  return undefined;
                },
              }}
            >
              {(field) => (
                <div>
                  <label htmlFor="weight" className="block text-sm font-semibold text-gray-700 mb-2">
                    Package Weight (units)
                  </label>
                  <input
                    id="weight"
                    type="number"
                    step="0.01"
                    value={field.state.value}
                    onChange={(e) => field.handleChange(e.target.value)}
                    onBlur={field.handleBlur}
                    placeholder="e.g., 50"
                    className="w-full px-4 py-3 border border-gray-300 rounded-lg shadow-sm focus:outline-none focus:ring-2 focus:ring-orange-500 focus:border-orange-500 transition-all"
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

          <div>
            <form.Field
              name="duration"
              validators={{
                onChange: ({ value }) => {
                  if (!value) {
                    return 'Duration is required';
                  }
                  const num = parseFloat(value);
                  if (isNaN(num)) {
                    return 'Duration must be a number';
                  }
                  if (num <= 0) {
                    return 'Duration must be a positive number';
                  }
                  return undefined;
                },
              }}
            >
              {(field) => (
                <div>
                  <label htmlFor="duration" className="block text-sm font-semibold text-gray-700 mb-2">
                    Stop Duration (minutes)
                  </label>
                  <input
                    id="duration"
                    type="number"
                    step="1"
                    value={field.state.value}
                    onChange={(e) => field.handleChange(e.target.value)}
                    onBlur={field.handleBlur}
                    placeholder="e.g., 15"
                    className="w-full px-4 py-3 border border-gray-300 rounded-lg shadow-sm focus:outline-none focus:ring-2 focus:ring-orange-500 focus:border-orange-500 transition-all"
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
        </div>

        <button
          type="submit"
          className="w-full bg-orange-600 text-white px-5 py-3 rounded-lg font-semibold hover:bg-orange-700 focus:outline-none focus:ring-2 focus:ring-orange-500 focus:ring-offset-2 transition-all shadow-sm hover:shadow-md"
        >
          <span className="flex items-center justify-center">
            <svg className="w-5 h-5 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6v6m0 0v6m0-6h6m-6 0H6" />
            </svg>
            Add Delivery Stop
          </span>
        </button>
      </form>

      {deliveryStops.length > 0 && (
        <div>
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-base font-bold text-gray-900 flex items-center">
              <svg className="w-5 h-5 mr-2 text-orange-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
              Delivery Stops
            </h3>
            <div className="flex items-center gap-3">
              <span className="bg-orange-100 text-orange-800 text-xs font-semibold px-3 py-1 rounded-full">
                {deliveryStops.length} {deliveryStops.length === 1 ? 'stop' : 'stops'}
              </span>
              <button
                type="button"
                onClick={() => {
                  setImportError(null);
                  setImportSuccess(null);
                  onRemoveAllStops();
                }}
                className="text-red-600 hover:text-white hover:bg-red-600 focus:outline-none focus:ring-2 focus:ring-red-500 rounded-lg px-3 py-1.5 transition-all font-medium text-sm"
              >
                Remove all stops
              </button>
            </div>
          </div>
          <div className="space-y-3">
            {deliveryStops.map((stop, index) => (
              <div
                key={stop.id}
                className="flex items-start justify-between p-4 bg-white rounded-lg border-2 border-gray-200 hover:border-orange-300 transition-all shadow-sm"
              >
                <div className="flex items-start flex-1">
                  <div className="w-10 h-10 bg-orange-100 rounded-lg flex items-center justify-center mr-3 flex-shrink-0">
                    <span className="text-orange-700 font-bold text-sm">{index + 1}</span>
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-semibold text-gray-900 mb-1">
                      {stop.address}
                    </p>
                    <div className="flex flex-wrap gap-3 text-xs text-gray-600">
                      <span className="flex items-center">
                        <svg className="w-4 h-4 mr-1 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4" />
                        </svg>
                        <span className="font-medium">Weight:</span> {stop.weight} units
                      </span>
                      <span className="flex items-center">
                        <svg className="w-4 h-4 mr-1 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                        </svg>
                        <span className="font-medium">Duration:</span> {stop.duration} min
                      </span>
                    </div>
                  </div>
                </div>
                <button
                  onClick={() => onRemoveStop(stop.id)}
                  className="ml-4 text-red-600 hover:text-white hover:bg-red-600 focus:outline-none focus:ring-2 focus:ring-red-500 rounded-lg px-3 py-2 transition-all font-medium text-sm flex-shrink-0"
                  aria-label={`Remove stop at ${stop.address}`}
                >
                  Remove
                </button>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
