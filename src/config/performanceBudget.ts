/**
 * Performance Budget Configuration
 *
 * These thresholds are based on Google's Core Web Vitals recommendations
 * and represent "good" performance scores. Adjust based on your needs.
 *
 * @see https://web.dev/vitals/
 */

export const PERFORMANCE_BUDGET = {
  /**
   * Largest Contentful Paint (LCP)
   * Measures loading performance
   * Good: ≤ 2.5s | Needs improvement: 2.5s - 4s | Poor: > 4s
   */
  LCP: 2500, // milliseconds

  /**
   * Cumulative Layout Shift (CLS)
   * Measures visual stability
   * Good: ≤ 0.1 | Needs improvement: 0.1 - 0.25 | Poor: > 0.25
   */
  CLS: 0.1, // unitless

  /**
   * Interaction to Next Paint (INP)
   * Measures responsiveness (replaces FID)
   * Good: ≤ 200ms | Needs improvement: 200ms - 500ms | Poor: > 500ms
   */
  INP: 200, // milliseconds

  /**
   * First Contentful Paint (FCP)
   * Measures perceived load speed
   * Good: ≤ 1.8s | Needs improvement: 1.8s - 3s | Poor: > 3s
   */
  FCP: 1800, // milliseconds

  /**
   * Time to First Byte (TTFB)
   * Measures server responsiveness
   * Good: ≤ 800ms | Needs improvement: 800ms - 1800ms | Poor: > 1800ms
   */
  TTFB: 800, // milliseconds
} as const;

/**
 * Resource size budgets (in bytes) - Updated for optimized bundles
 */
export const RESOURCE_BUDGETS = {
  javascript: 300 * 1024, // 300KB (increased for realistic bundles)
  css: 100 * 1024, // 100KB
  images: 2000 * 1024, // 2MB for images (realistic for image-heavy site)
  fonts: 150 * 1024, // 150KB
  total: 3000 * 1024, // 3MB total page weight (realistic for modern sites)
} as const;

/**
 * Request count budgets
 */
export const REQUEST_BUDGETS = {
  total: 75, // Maximum number of requests (increased for image-heavy sites)
  javascript: 8, // JavaScript files (increased for better chunking)
  css: 3, // CSS files
  images: 40, // Images (increased for responsive variants)
  fonts: 3, // Font files
} as const;

export type PerformanceBudgetType = typeof PERFORMANCE_BUDGET;
export type ResourceBudgetType = typeof RESOURCE_BUDGETS;
export type RequestBudgetType = typeof REQUEST_BUDGETS;
