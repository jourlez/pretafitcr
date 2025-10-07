/**
 * Test Mock Type Definitions
 *
 * Centralized type definitions for test mocks to replace 'any' types
 * and maintain type safety across test files.
 */

/**
 * Mock IntersectionObserver for testing lazy loading and visibility detection
 */
export type MockIntersectionObserver = {
  observe: (target: Element) => void;
  unobserve: (target: Element) => void;
  disconnect: () => void;
};

/**
 * Mock IntersectionObserver constructor type
 */
export type MockIntersectionObserverConstructor = new (
  callback: IntersectionObserverCallback,
  options?: IntersectionObserverInit
) => MockIntersectionObserver;

/**
 * Mock DOM element with commonly used properties for testing
 */
export type MockElement = Partial<HTMLElement> & {
  dataset: Record<string, string>;
  getAttribute: (name: string) => string | null;
  setAttribute: (name: string, value: string) => void;
};

/**
 * Generic mock event handler for test callbacks
 */
export type MockEventHandler = (...args: unknown[]) => void | Promise<void>;

/**
 * Extended global type with mocked window and IntersectionObserver
 */
export type GlobalWithWindow = typeof globalThis & {
  window: Record<string, unknown>;
  IntersectionObserver: MockIntersectionObserverConstructor;
};

/**
 * Mock PerformanceEntry for Web Vitals testing
 */
export type MockPerformanceEntry = Partial<PerformanceEntry> & {
  name: string;
  entryType: string;
  startTime: number;
  duration: number;
};

/**
 * Mock PerformanceObserver for testing performance monitoring
 */
export type MockPerformanceObserver = {
  observe: (options: PerformanceObserverInit) => void;
  disconnect: () => void;
  takeRecords: () => PerformanceEntryList;
};
