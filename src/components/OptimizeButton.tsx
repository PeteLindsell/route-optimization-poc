import { useState } from 'react';
import type { Vehicle, DeliveryStop } from '../types';

interface OptimizeButtonProps {
  apiKey: string;
  vehicles: Vehicle[];
  startPoint: string;
  deliveryStops: DeliveryStop[];
  onOptimize: () => void;
  isLoading?: boolean;
}

export function OptimizeButton({
  apiKey,
  vehicles,
  startPoint,
  deliveryStops,
  onOptimize,
  isLoading = false,
}: OptimizeButtonProps) {
  const [validationErrors, setValidationErrors] = useState<string[]>([]);

  const validateInputs = (): boolean => {
    const errors: string[] = [];

    if (!apiKey || apiKey.trim().length === 0) {
      errors.push('Google API key is required. Please enter your API key above.');
    }

    if (!vehicles || vehicles.length === 0) {
      errors.push('At least one vehicle must be configured. Add a vehicle with capacity.');
    }

    if (!startPoint || startPoint.trim().length === 0) {
      errors.push('Start point address is required. Enter the starting location for all routes.');
    }

    if (!deliveryStops || deliveryStops.length === 0) {
      errors.push('At least one delivery stop is required. Add delivery locations with weight and duration.');
    }

    setValidationErrors(errors);
    return errors.length === 0;
  };

  const handleClick = () => {
    if (validateInputs()) {
      setValidationErrors([]);
      onOptimize();
    }
  };

  return (
    <div className="space-y-4">
      <div className="bg-gradient-to-r from-indigo-50 to-blue-50 rounded-lg p-4 border border-indigo-200">
        <p className="text-sm text-gray-700">
          Ready to optimize? Click the button below to generate efficient routes for your fleet.
        </p>
      </div>
      
      <button
        onClick={handleClick}
        disabled={isLoading}
        className={`w-full px-6 py-4 rounded-xl font-bold text-lg text-white transition-all shadow-lg ${
          isLoading
            ? 'bg-gray-400 cursor-not-allowed'
            : 'bg-gradient-to-r from-indigo-600 to-blue-600 hover:from-indigo-700 hover:to-blue-700 active:scale-[0.98] hover:shadow-xl'
        }`}
      >
        {isLoading ? (
          <span className="flex items-center justify-center">
            <svg
              className="animate-spin -ml-1 mr-3 h-6 w-6 text-white"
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
            Optimizing Routes...
          </span>
        ) : (
          <span className="flex items-center justify-center">
            <svg className="w-6 h-6 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
            </svg>
            Optimize Routes
          </span>
        )}
      </button>

      {validationErrors.length > 0 && (
        <div className="bg-red-50 border-2 border-red-200 rounded-xl p-5 shadow-sm" role="alert">
          <div className="flex items-start">
            <div className="flex-shrink-0 w-10 h-10 bg-red-100 rounded-lg flex items-center justify-center mr-3">
              <svg
                className="h-6 w-6 text-red-600"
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
            </div>
            <div className="flex-1">
              <h3 className="text-base font-bold text-red-900 mb-3">
                Cannot optimize routes
              </h3>
              <p className="text-sm text-red-800 mb-3">Please complete the following requirements:</p>
              <ul className="space-y-2">
                {validationErrors.map((error, index) => (
                  <li key={index} className="text-sm text-red-700 flex items-start">
                    <svg className="w-5 h-5 mr-2 flex-shrink-0 text-red-500" fill="currentColor" viewBox="0 0 20 20">
                      <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clipRule="evenodd" />
                    </svg>
                    <span>{error}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
