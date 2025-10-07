/**
 * Web Vitals Monitoring Utility
 *
 * Tracks Core Web Vitals and sends metrics to Sentry for performance monitoring.
 * Core Web Vitals measured:
 * - LCP (Largest Contentful Paint): < 2.5s = Good
 * - FID (First Input Delay): < 100ms = Good
 * - CLS (Cumulative Layout Shift): < 0.1 = Good
 * - INP (Interaction to Next Paint): < 200ms = Good
 * - FCP (First Contentful Paint): < 1.8s = Good
 * - TTFB (Time to First Byte): < 800ms = Good
 *
 * @see https://web.dev/vitals/
 */

import * as Sentry from '@sentry/astro';
import { logger } from './logger';
import {
  PERFORMANCE_BUDGET,
  RESOURCE_BUDGETS,
} from '../config/performanceBudget';

// Import type only (doesn't add to bundle)
import type { Metric } from 'web-vitals';

/**
 * Types for external tools that might not be available
 */
declare global {
  interface Window {
    gtag?: (
      command: 'event' | 'config' | 'set',
      targetId: string,
      config?: Record<string, unknown>
    ) => void;
  }
}

/**
 * Core Web Vitals thresholds
 * Based on Google's recommendations for "good" performance
 * Note: FID was replaced by INP in web-vitals v4
 */
export const WEB_VITALS_THRESHOLDS = PERFORMANCE_BUDGET;

/**
 * Get rating for a metric value
 */
export function getRating(
  name: string,
  value: number
): 'good' | 'needs-improvement' | 'poor' {
  const threshold =
    WEB_VITALS_THRESHOLDS[name as keyof typeof WEB_VITALS_THRESHOLDS];

  if (!threshold) {
    return 'good';
  }

  // CLS is special - lower is better, and it's not in milliseconds
  if (name === 'CLS') {
    if (value <= 0.1) return 'good';
    if (value <= 0.25) return 'needs-improvement';
    return 'poor';
  }

  // For time-based metrics
  if (value <= threshold) return 'good';
  if (value <= threshold * 2) return 'needs-improvement';
  return 'poor';
}

/**
 * Send metric data to monitoring services
 */
function sendToAnalytics(metric: Metric) {
  const { name, value, rating, id, navigationType } = metric;

  // Log to console in development
  if (import.meta.env.DEV) {
    logger.info(
      {
        metric: 'web-vitals',
        name,
        value: Math.round(name === 'CLS' ? value * 1000 : value),
        rating,
        id,
        navigationType,
      },
      '[Web Vitals]'
    );
  }

  // Send to Sentry
  try {
    Sentry.captureMessage(`Web Vital: ${name}`, {
      level: rating === 'poor' ? 'warning' : 'info',
      tags: {
        'web-vital': name,
        'web-vital.rating': rating,
        'navigation.type': navigationType,
      },
      extra: {
        value: Math.round(name === 'CLS' ? value * 1000 : value),
        delta: metric.delta,
        id: metric.id,
      },
      contexts: {
        performance: {
          name,
          value,
          rating,
          threshold:
            WEB_VITALS_THRESHOLDS[name as keyof typeof WEB_VITALS_THRESHOLDS],
        },
      },
    });
  } catch (error) {
    logger.error({ err: error }, 'Error sending metric to Sentry');
  }

  // Send to Google Analytics if configured
  if (typeof window !== 'undefined' && typeof window.gtag !== 'undefined') {
    try {
      window.gtag('event', name, {
        value: Math.round(name === 'CLS' ? value * 1000 : value),
        event_category: 'Web Vitals',
        event_label: id,
        metric_rating: rating,
        navigation_type: navigationType,
        non_interaction: true,
      });
    } catch (error) {
      logger.error({ err: error }, 'Error sending metric to Google Analytics');
    }
  }
}

/**
 * Initialize Web Vitals tracking
 * Call this function once when the page loads
 * Lazy loads web-vitals library to reduce initial bundle size
 */
export async function initWebVitals() {
  try {
    // Dynamically import web-vitals to reduce initial bundle
    const { onCLS, onFCP, onLCP, onTTFB, onINP } = await import('web-vitals');

    // Track all Core Web Vitals
    // Note: FID (First Input Delay) was replaced by INP (Interaction to Next Paint) in web-vitals v4
    onCLS(sendToAnalytics);
    onFCP(sendToAnalytics);
    onLCP(sendToAnalytics);
    onTTFB(sendToAnalytics);
    onINP(sendToAnalytics);

    // Log initialization in development
    if (import.meta.env.DEV) {
      logger.debug('[Web Vitals] Monitoring initialized');
    }
  } catch (error) {
    logger.error({ err: error }, 'Error initializing Web Vitals');
    // Report initialization error to Sentry
    Sentry.captureException(error, {
      tags: {
        component: 'web-vitals',
        action: 'initialization',
      },
    });
  }
}

/**
 * Performance budget check
 * Call this to verify if page meets performance budget
 */
export interface PerformanceBudget {
  LCP?: number;
  CLS?: number;
  INP?: number;
  FCP?: number;
  TTFB?: number;
}

export function checkPerformanceBudget(
  metrics: Record<string, number>,
  budget: PerformanceBudget = WEB_VITALS_THRESHOLDS
): { passed: boolean; failures: string[] } {
  const failures: string[] = [];

  Object.entries(budget).forEach(([metric, threshold]) => {
    const value = metrics[metric];
    if (value !== undefined && value > threshold) {
      failures.push(`${metric}: ${value} > ${threshold}`);
    }
  });

  return {
    passed: failures.length === 0,
    failures,
  };
}

/**
 * Get performance data from Navigation Timing API
 * Uses PerformanceNavigationTiming (Level 2) instead of deprecated performance.timing
 */
export function getNavigationTiming() {
  if (typeof performance === 'undefined') {
    return null;
  }

  // Use modern Navigation Timing API Level 2
  const navEntries = performance.getEntriesByType(
    'navigation'
  ) as PerformanceNavigationTiming[];

  if (!navEntries || navEntries.length === 0) {
    return null;
  }

  const timing = navEntries[0];

  return {
    // Page load times
    redirect: timing.redirectEnd - timing.redirectStart,
    dns: timing.domainLookupEnd - timing.domainLookupStart,
    tcp: timing.connectEnd - timing.connectStart,
    request: timing.responseStart - timing.requestStart,
    response: timing.responseEnd - timing.responseStart,
    processing: timing.domComplete - timing.domInteractive,
    onLoad: timing.loadEventEnd - timing.loadEventStart,

    // Total times
    domContentLoaded: timing.domContentLoadedEventEnd - timing.fetchStart,
    loadComplete: timing.loadEventEnd - timing.fetchStart,

    // Navigation type (modern API)
    navigationType: timing.type,
    redirectCount: timing.redirectCount,
  };
}

/**
 * Get resource timing data
 */
export function getResourceTiming() {
  if (typeof performance === 'undefined' || !performance.getEntriesByType) {
    return [];
  }

  return performance
    .getEntriesByType('resource')
    .map((entry: PerformanceResourceTiming) => ({
      name: entry.name,
      type: entry.initiatorType,
      duration: Math.round(entry.duration),
      size: entry.transferSize,
    }))
    .filter(resource => resource.duration > 0);
}

/**
 * Log performance summary to console (development only)
 */
export function logPerformanceSummary() {
  if (!import.meta.env.DEV) return;

  const nav = getNavigationTiming();
  const resources = getResourceTiming();

  logger.info(
    {
      summary: 'Performance Summary',
      navigationTiming: nav,
      resourceCount: resources.length,
      totalResourceDuration: Math.round(
        resources.reduce((sum, r) => sum + r.duration, 0)
      ),
    },
    '📊 Performance Summary'
  );
}

/**
 * Analyze bundle size and resource usage
 */
export function analyzeBundleSize(): Promise<{
  javascript: number;
  css: number;
  images: number;
  fonts: number;
  total: number;
  budgetStatus: {
    passed: boolean;
    violations: string[];
  };
}> {
  return new Promise(resolve => {
    if (typeof performance === 'undefined' || !performance.getEntriesByType) {
      resolve({
        javascript: 0,
        css: 0,
        images: 0,
        fonts: 0,
        total: 0,
        budgetStatus: { passed: true, violations: [] },
      });
      return;
    }

    // Wait for page load to get accurate resource sizes
    if (document.readyState === 'complete') {
      resolve(calculateResourceSizes());
    } else {
      window.addEventListener('load', () => {
        resolve(calculateResourceSizes());
      });
    }
  });
}

function calculateResourceSizes() {
  const resources = performance.getEntriesByType(
    'resource'
  ) as PerformanceResourceTiming[];

  const sizes = {
    javascript: 0,
    css: 0,
    images: 0,
    fonts: 0,
    total: 0,
  };

  resources.forEach(resource => {
    const size = resource.transferSize || 0;
    sizes.total += size;

    // Categorize by type
    if (resource.initiatorType === 'script' || resource.name.includes('.js')) {
      sizes.javascript += size;
    } else if (
      resource.initiatorType === 'link' ||
      resource.name.includes('.css')
    ) {
      sizes.css += size;
    } else if (
      resource.initiatorType === 'img' ||
      /\.(jpg|jpeg|png|webp|avif|gif|svg)/.test(resource.name)
    ) {
      sizes.images += size;
    } else if (/\.(woff2?|ttf|otf|eot)/.test(resource.name)) {
      sizes.fonts += size;
    }
  });

  // Check against performance budget
  const violations: string[] = [];

  if (sizes.javascript > RESOURCE_BUDGETS.javascript) {
    violations.push(
      `JavaScript: ${Math.round(sizes.javascript / 1024)}KB > ${Math.round(RESOURCE_BUDGETS.javascript / 1024)}KB`
    );
  }

  if (sizes.css > RESOURCE_BUDGETS.css) {
    violations.push(
      `CSS: ${Math.round(sizes.css / 1024)}KB > ${Math.round(RESOURCE_BUDGETS.css / 1024)}KB`
    );
  }

  if (sizes.images > RESOURCE_BUDGETS.images) {
    violations.push(
      `Images: ${Math.round(sizes.images / 1024)}KB > ${Math.round(RESOURCE_BUDGETS.images / 1024)}KB`
    );
  }

  if (sizes.fonts > RESOURCE_BUDGETS.fonts) {
    violations.push(
      `Fonts: ${Math.round(sizes.fonts / 1024)}KB > ${Math.round(RESOURCE_BUDGETS.fonts / 1024)}KB`
    );
  }

  if (sizes.total > RESOURCE_BUDGETS.total) {
    violations.push(
      `Total: ${Math.round(sizes.total / 1024)}KB > ${Math.round(RESOURCE_BUDGETS.total / 1024)}KB`
    );
  }

  const budgetStatus = {
    passed: violations.length === 0,
    violations,
  };

  // Log budget violations in development
  if (import.meta.env.DEV && violations.length > 0) {
    logger.warn(
      { violations, sizes },
      '⚠️ Performance budget violations detected'
    );
  }

  // Report to Sentry if budget is exceeded in production
  if (violations.length > 0 && import.meta.env.PROD) {
    Sentry.captureMessage('Performance budget exceeded', {
      level: 'warning',
      tags: {
        component: 'performance-budget',
        environment: 'production',
      },
      extra: {
        violations,
        sizes,
        budgets: RESOURCE_BUDGETS,
      },
    });
  }

  return {
    ...sizes,
    budgetStatus,
  };
}

/**
 * Monitor and optimize largest contentful paint (LCP) element
 */
export function optimizeLCPElement() {
  if (typeof window === 'undefined') return;

  const observer = new PerformanceObserver(list => {
    for (const entry of list.getEntries()) {
      if (entry.entryType === 'largest-contentful-paint') {
        const lcpEntry = entry as PerformanceEntry & {
          element?: Element;
          loadTime?: number;
          size?: number;
        };

        if (lcpEntry.element && import.meta.env.DEV) {
          logger.info(
            {
              element: lcpEntry.element.tagName,
              size: lcpEntry.size,
              loadTime: lcpEntry.loadTime,
              elementClasses: lcpEntry.element.className,
              elementId: lcpEntry.element.id,
            },
            '🎯 LCP Element detected'
          );

          // Add optimization hints for developers
          if (lcpEntry.element.tagName === 'IMG') {
            const img = lcpEntry.element as HTMLImageElement;
            if (!img.loading || img.loading !== 'eager') {
              logger.warn('LCP image should have loading="eager" attribute');
            }
            if (!img.fetchPriority || img.fetchPriority !== 'high') {
              logger.warn(
                'LCP image should have fetchpriority="high" attribute'
              );
            }
          }
        }
      }
    }
  });

  try {
    observer.observe({ entryTypes: ['largest-contentful-paint'] });
  } catch (error) {
    logger.error({ err: error }, 'Error observing LCP elements');
  }
}

/**
 * Initialize comprehensive performance monitoring
 */
export async function initPerformanceMonitoring() {
  // Initialize Web Vitals
  await initWebVitals();

  // Monitor LCP optimization opportunities
  optimizeLCPElement();

  // Analyze bundle size after page load
  if (typeof window !== 'undefined') {
    window.addEventListener('load', async () => {
      try {
        const bundleAnalysis = await analyzeBundleSize();

        if (import.meta.env.DEV) {
          logger.info(
            {
              bundleAnalysis,
              passed: bundleAnalysis.budgetStatus.passed,
            },
            '📦 Bundle Analysis Complete'
          );
        }
      } catch (error) {
        logger.error({ err: error }, 'Error analyzing bundle size');
      }
    });
  }
}
