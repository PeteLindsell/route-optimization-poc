interface StartPointInputProps {
  value: string;
  onChange: (address: string) => void;
}

export function StartPointInput({ value, onChange }: StartPointInputProps) {
  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    onChange(e.target.value);
  };

  // Validate that the input is not empty or only whitespace
  const isValid = value.trim().length > 0;
  const showError = value.length > 0 && !isValid;

  return (
    <div className="space-y-3">
      <div className="bg-gradient-to-r from-purple-50 to-indigo-50 rounded-lg p-4 border border-purple-200">
        <p className="text-sm text-gray-700">
          Specify the depot or warehouse address where all vehicles will start and end their routes.
        </p>
      </div>
      
      <div>
        <label htmlFor="start-point" className="block text-sm font-semibold text-gray-700 mb-2">
          Start Point Address
        </label>
        <div className="relative">
          <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
            <svg className="h-5 w-5 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
            </svg>
          </div>
          <input
            id="start-point"
            type="text"
            value={value}
            onChange={handleChange}
            placeholder="e.g., 1600 Amphitheatre Parkway, Mountain View, CA 94043"
            className={`w-full pl-10 pr-4 py-3 border rounded-lg focus:ring-2 focus:outline-none transition-all shadow-sm ${
              showError
                ? 'border-red-300 focus:ring-red-500 focus:border-red-500'
                : 'border-gray-300 focus:ring-purple-500 focus:border-purple-500'
            }`}
            aria-invalid={showError}
            aria-describedby={showError ? 'start-point-error' : undefined}
          />
        </div>
        {showError && (
          <p id="start-point-error" className="mt-2 text-sm text-red-600 flex items-center">
            <svg className="w-4 h-4 mr-1" fill="currentColor" viewBox="0 0 20 20">
              <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7 4a1 1 0 11-2 0 1 1 0 012 0zm-1-9a1 1 0 00-1 1v4a1 1 0 102 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
            </svg>
            Start point address cannot be empty or only whitespace
          </p>
        )}
      </div>
    </div>
  );
}
