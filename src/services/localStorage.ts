import type { Vehicle, DeliveryStop } from '../types';

/**
 * Form data structure for localStorage persistence
 */
export interface FormData {
  apiKey: string;
  projectId: string;
  geocodingApiKey: string;
  vehicles: Vehicle[];
  startPoint: string;
  deliveryStops: DeliveryStop[];
}

const FORM_DATA_KEY = 'route-optimization-form-data';

/**
 * Validates that the loaded data has the correct structure
 */
function isValidFormData(data: unknown): data is FormData {
  if (!data || typeof data !== 'object') {
    return false;
  }

  const obj = data as Record<string, unknown>;

  // Check required string fields
  if (typeof obj.apiKey !== 'string' || 
      typeof obj.projectId !== 'string' || 
      typeof obj.geocodingApiKey !== 'string' ||
      typeof obj.startPoint !== 'string') {
    return false;
  }

  // Check vehicles array
  if (!Array.isArray(obj.vehicles)) {
    return false;
  }
  for (const vehicle of obj.vehicles) {
    if (!vehicle || typeof vehicle !== 'object') {
      return false;
    }
    const v = vehicle as Record<string, unknown>;
    if (typeof v.id !== 'string' || typeof v.capacity !== 'number') {
      return false;
    }
  }

  // Check deliveryStops array
  if (!Array.isArray(obj.deliveryStops)) {
    return false;
  }
  for (const stop of obj.deliveryStops) {
    if (!stop || typeof stop !== 'object') {
      return false;
    }
    const s = stop as Record<string, unknown>;
    if (typeof s.id !== 'string' || 
        typeof s.address !== 'string' || 
        typeof s.weight !== 'number' || 
        typeof s.duration !== 'number') {
      return false;
    }
  }

  return true;
}

/**
 * Saves form data to localStorage
 * @throws Error if localStorage quota is exceeded
 */
export function saveFormData(data: FormData): void {
  try {
    const serialized = JSON.stringify(data);
    localStorage.setItem(FORM_DATA_KEY, serialized);
  } catch (error) {
    if (error instanceof Error) {
      // Check for quota exceeded error
      if (error.name === 'QuotaExceededError' || 
          error.message.includes('quota') || 
          error.message.includes('storage')) {
        throw new Error('Browser storage quota exceeded. Please clear some data.');
      }
      throw new Error(`Failed to save form data: ${error.message}`);
    }
    throw new Error('Failed to save form data: Unknown error');
  }
}

/**
 * Loads form data from localStorage
 * Returns null if no data exists or if data is corrupted
 */
export function loadFormData(): FormData | null {
  try {
    const serialized = localStorage.getItem(FORM_DATA_KEY);
    
    if (!serialized) {
      return null;
    }

    const parsed = JSON.parse(serialized);
    
    // Validate the structure
    if (!isValidFormData(parsed)) {
      console.warn('Corrupted form data in localStorage, ignoring');
      return null;
    }

    return parsed;
  } catch (error) {
    // Handle JSON parse errors or other issues
    console.error('Failed to load form data from localStorage:', error);
    return null;
  }
}

/**
 * Clears form data from localStorage
 */
export function clearFormData(): void {
  try {
    localStorage.removeItem(FORM_DATA_KEY);
  } catch (error) {
    console.error('Failed to clear form data:', error);
  }
}
