import * as Sentry from '@sentry/astro';
import { PUBLIC_SENTRY_DSN } from 'astro:env/client';

// Get environment variables (CLIENT-SIDE)
const SENTRY_DSN = PUBLIC_SENTRY_DSN;
const NODE_ENV = import.meta.env.MODE;
const SENTRY_RELEASE =
  import.meta.env.SENTRY_RELEASE || `pretafit-${new Date().toISOString()}`;
const IS_PRODUCTION = import.meta.env.PROD;

// Initialize Sentry for client-side (browser)
// Only initialize if DSN is provided (disabled in development without DSN)
if (SENTRY_DSN) {
  Sentry.init({
    dsn: SENTRY_DSN,
    environment: NODE_ENV,
    release: SENTRY_RELEASE,
    enabled: IS_PRODUCTION || !!SENTRY_DSN, // Only enable if production OR DSN explicitly set
    // Adds request headers and IP for users
    sendDefaultPii: true,

    // Performance monitoring configuration
    // Reduce sampling to minimize bundle impact
    tracesSampleRate: IS_PRODUCTION ? 0.05 : 1.0, // 5% in prod, 100% in dev
    profilesSampleRate: IS_PRODUCTION ? 0 : 1.0, // Disable profiling in prod to save bundle size

    // Error sampling (capture all errors)
    sampleRate: 1.0,

    // Debug mode (only in development)
    debug: !IS_PRODUCTION,

    // Ignore specific error patterns
    ignoreErrors: [
      // Browser extensions
      'top.GLOBALS',
      'chrome-extension://',
      'moz-extension://',
      // Source map errors
      /source\s?map/i,
      /sourcemap/i,
      // Network errors
      'NetworkError',
      'Failed to fetch',
      // ResizeObserver
      'ResizeObserver loop limit exceeded',
      'ResizeObserver loop completed with undelivered notifications',
      // Ad blockers
      'SecurityError',
    ],

    // Ignore URLs (don't send errors from these sources)
    denyUrls: [
      // Browser extensions
      /extensions\//i,
      /^chrome:\/\//i,
      /^moz-extension:\/\//i,
      // Source maps
      /\.map$/i,
      // Sentry CDN (avoid recursive errors)
      /sentry.*\.js/i,
    ],

    // Error Filtering
    beforeSend(event, _hint) {
      // Filter out development noise
      if (import.meta.env.DEV) {
        return event;
      }

      // Get error message and request URL
      const errorMsg = event.exception?.values?.[0]?.value || '';
      const errorType = event.exception?.values?.[0]?.type || '';
      const requestUrl = event.request?.url || '';

      // Filter out known issues
      if (
        event.exception?.values?.[0]?.value?.includes(
          'ResizeObserver loop limit exceeded'
        )
      ) {
        return null;
      }

      // Filter out source map 404s and Sentry CDN errors
      if (
        errorMsg.includes('sourcemap') ||
        errorMsg.includes('source map') ||
        errorMsg.includes('sentry-cdn') ||
        errorMsg.includes('.map') ||
        requestUrl.includes('.map') ||
        requestUrl.includes('sentry')
      ) {
        return null;
      }

      // Filter out 404 errors for non-critical resources
      if (
        errorType === 'Error' &&
        (errorMsg.includes('404') || errorMsg.includes('Failed to fetch'))
      ) {
        // Allow 404s for actual user-facing resources
        if (
          !requestUrl.includes('/api/') &&
          !requestUrl.includes('/assets/') &&
          !requestUrl.includes('/optimized/')
        ) {
          return null;
        }
      }

      return event;
    },

    // Initial scope configuration
    initialScope: {
      tags: {
        component: 'astro-frontend',
        runtime: 'browser',
      },
    },

    // Browser-specific integrations
    // Minimal integrations to reduce bundle size
    integrations: [
      // Basic browser tracing only
      Sentry.browserTracingIntegration({
        enableInp: false, // Disable INP to reduce bundle
        enableLongTask: false, // Disable long task monitoring
      }),
    ],
  });
}
