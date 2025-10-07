import { describe, it, expect } from 'vitest';
import {
  formatDebugData,
  type DebugContext,
  createTimezoneDebugData,
  createLoadingErrorDebugData,
  createMapDebugData,
} from '../debug';

describe('debug.ts', () => {
  describe('formatDebugData', () => {
    it('should format basic debug context', () => {
      const context: DebugContext = {
        component: 'TestComponent',
        operation: 'test_operation',
      };

      const result = formatDebugData(context);

      expect(result).toHaveProperty('component', 'TestComponent');
      expect(result).toHaveProperty('operation', 'test_operation');
      expect(result).toHaveProperty('timestamp');
      expect(result.severity).toBe('info'); // default severity
    });

    it('should format error messages correctly', () => {
      const error = new Error('Test error message');
      const context: DebugContext = {
        component: 'TestComponent',
        operation: 'error_test',
        error,
      };

      const result = formatDebugData(context);

      expect(result.errorMessage).toBe('Test error message');
      expect(result.error).toBe(error);
    });

    it('should handle non-Error objects', () => {
      const context: DebugContext = {
        component: 'TestComponent',
        operation: 'string_error',
        error: 'String error',
      };

      const result = formatDebugData(context);

      expect(result.errorMessage).toBe('String error');
    });

    it('should include context data', () => {
      const context: DebugContext = {
        component: 'TestComponent',
        operation: 'with_context',
        context: {
          userId: 123,
          action: 'submit',
        },
      };

      const result = formatDebugData(context);

      expect(result.context).toEqual({
        userId: 123,
        action: 'submit',
      });
    });

    it('should respect custom severity levels', () => {
      const warnContext: DebugContext = {
        component: 'TestComponent',
        operation: 'warning',
        severity: 'warn',
      };

      const errorContext: DebugContext = {
        component: 'TestComponent',
        operation: 'error',
        severity: 'error',
      };

      expect(formatDebugData(warnContext).severity).toBe('warn');
      expect(formatDebugData(errorContext).severity).toBe('error');
    });

    it('should include fallback information', () => {
      const context: DebugContext = {
        component: 'TestComponent',
        operation: 'with_fallback',
        fallback: 'Using default value',
      };

      const result = formatDebugData(context);

      expect(result.fallback).toBe('Using default value');
    });

    it('should generate valid ISO timestamp', () => {
      const context: DebugContext = {
        component: 'TestComponent',
        operation: 'timestamp_test',
      };

      const result = formatDebugData(context);

      expect(result.timestamp).toMatch(
        /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/
      );
      expect(new Date(result.timestamp).toString()).not.toBe('Invalid Date');
    });
  });

  describe('createTimezoneDebugData', () => {
    it('should create timezone debug data with all required fields', () => {
      const error = new Error('Invalid timezone');
      const result = createTimezoneDebugData(
        'CountdownTimer',
        'Invalid/Timezone',
        error,
        'America/Costa_Rica'
      );

      expect(result.component).toBe('CountdownTimer');
      expect(result.operation).toBe('timezone_validation');
      expect(result.context).toHaveProperty(
        'invalidTimezone',
        'Invalid/Timezone'
      );
      expect(result.context).toHaveProperty(
        'fallbackTimezone',
        'America/Costa_Rica'
      );
      expect(result.severity).toBe('warn');
      expect(result.errorMessage).toBe('Invalid timezone');
    });
  });

  describe('createLoadingErrorDebugData', () => {
    it('should create loading error debug data', () => {
      const error = new Error('Failed to load');
      const result = createLoadingErrorDebugData(
        'Reviews',
        'load_reviews',
        error,
        'Empty reviews array'
      );

      expect(result.component).toBe('Reviews');
      expect(result.operation).toBe('load_reviews');
      expect(result.error).toBe(error);
      expect(result.context).toHaveProperty('loadingFailed', true);
      expect(result.context).toHaveProperty(
        'fallbackDataUsed',
        'Empty reviews array'
      );
      expect(result.severity).toBe('error');
    });
  });

  describe('createMapDebugData', () => {
    it('should create map debug data with error', () => {
      const error = new Error('Map API timeout');
      const result = createMapDebugData(
        'map_load_timeout',
        error,
        'https://maps.google.com/embed/123',
        true
      );

      expect(result.component).toBe('Location');
      expect(result.operation).toBe('map_load_timeout');
      expect(result.context).toHaveProperty(
        'mapUrl',
        'https://maps.google.com/embed/123'
      );
      expect(result.context).toHaveProperty('fallbackShown', true);
      expect(result.fallback).toBe(
        'Showing location information without interactive map'
      );
      expect(result.severity).toBe('warn');
    });
  });
});
