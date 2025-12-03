import { describe, it, expect, beforeEach, vi } from 'vitest';
import { saveFormData, loadFormData, clearFormData } from './localStorage';
import type { FormData } from './localStorage';

describe('localStorage service', () => {
  beforeEach(() => {
    // Clear localStorage before each test
    localStorage.clear();
  });

  describe('saveFormData and loadFormData', () => {
    it('should save and load form data correctly', () => {
      const formData: FormData = {
        apiKey: 'test-api-key',
        projectId: 'test-project',
        geocodingApiKey: 'test-geocoding-key',
        vehicles: [
          { id: 'v1', capacity: 100 },
          { id: 'v2', capacity: 200 }
        ],
        startPoint: '123 Main St',
        deliveryStops: [
          { id: 's1', address: '456 Elm St', weight: 50, duration: 10 },
          { id: 's2', address: '789 Oak Ave', weight: 75, duration: 15 }
        ]
      };

      saveFormData(formData);
      const loaded = loadFormData();

      expect(loaded).toEqual(formData);
    });

    it('should return null when no data exists', () => {
      const loaded = loadFormData();
      expect(loaded).toBeNull();
    });

    it('should handle empty arrays', () => {
      const formData: FormData = {
        apiKey: '',
        projectId: '',
        geocodingApiKey: '',
        vehicles: [],
        startPoint: '',
        deliveryStops: []
      };

      saveFormData(formData);
      const loaded = loadFormData();

      expect(loaded).toEqual(formData);
    });

    it('should return null for corrupted data', () => {
      // Manually set invalid JSON
      localStorage.setItem('route-optimization-form-data', 'invalid-json{');
      
      const loaded = loadFormData();
      expect(loaded).toBeNull();
    });

    it('should return null for data with invalid structure', () => {
      // Save data with missing required fields
      localStorage.setItem('route-optimization-form-data', JSON.stringify({
        apiKey: 'test',
        // missing other required fields
      }));
      
      const loaded = loadFormData();
      expect(loaded).toBeNull();
    });

    it('should return null for data with invalid vehicle structure', () => {
      localStorage.setItem('route-optimization-form-data', JSON.stringify({
        apiKey: 'test',
        projectId: 'test',
        geocodingApiKey: 'test',
        vehicles: [{ id: 'v1' }], // missing capacity
        startPoint: '',
        deliveryStops: []
      }));
      
      const loaded = loadFormData();
      expect(loaded).toBeNull();
    });

    it('should return null for data with invalid delivery stop structure', () => {
      localStorage.setItem('route-optimization-form-data', JSON.stringify({
        apiKey: 'test',
        projectId: 'test',
        geocodingApiKey: 'test',
        vehicles: [],
        startPoint: '',
        deliveryStops: [{ id: 's1', address: '123 Main' }] // missing weight and duration
      }));
      
      const loaded = loadFormData();
      expect(loaded).toBeNull();
    });
  });

  describe('clearFormData', () => {
    it('should clear form data from localStorage', () => {
      const formData: FormData = {
        apiKey: 'test-api-key',
        projectId: 'test-project',
        geocodingApiKey: 'test-geocoding-key',
        vehicles: [],
        startPoint: '',
        deliveryStops: []
      };

      saveFormData(formData);
      expect(loadFormData()).toEqual(formData);

      clearFormData();
      expect(loadFormData()).toBeNull();
    });
  });

  describe('error handling', () => {
    it('should throw error when quota is exceeded', () => {
      // Mock localStorage.setItem to throw QuotaExceededError
      const originalSetItem = Storage.prototype.setItem;
      Storage.prototype.setItem = vi.fn(() => {
        const error = new Error('QuotaExceededError');
        error.name = 'QuotaExceededError';
        throw error;
      });

      const formData: FormData = {
        apiKey: 'test',
        projectId: 'test',
        geocodingApiKey: 'test',
        vehicles: [],
        startPoint: '',
        deliveryStops: []
      };

      expect(() => saveFormData(formData)).toThrow('Browser storage quota exceeded');

      // Restore original
      Storage.prototype.setItem = originalSetItem;
    });
  });
});
