import * as Sentry from '@sentry/astro';
import { PUBLIC_SENTRY_DSN } from 'astro:env/client';

// Get environment variables (CLIENT-SIDE)
const SENTRY_DSN = PUBLIC_SENTRY_DSN;
const NODE_ENV = import.meta.env.MODE;
const SENTRY_RELEASE =
  import.meta.env.SENTRY_RELEASE || `pretafit-${new Date().toISOString()}`;
const IS_PRODUCTION = import.meta.env.PROD;

// Initialize Sentry for client-side (browser)
Sentry.init({
  dsn: SENTRY_DSN,
  environment: NODE_ENV,
  release: SENTRY_RELEASE,

  // Performance monitoring configuration
  // Reduce sampling to minimize bundle impact
  tracesSampleRate: IS_PRODUCTION ? 0.05 : 1.0, // 5% in prod, 100% in dev
  profilesSampleRate: IS_PRODUCTION ? 0 : 1.0, // Disable profiling in prod to save bundle size

  // Error sampling (capture all errors)
  sampleRate: 1.0,

  // Debug mode (only in development)
  debug: !IS_PRODUCTION,

  // Error Filtering
  beforeSend(event, _hint) {
    // Filter out development noise
    if (import.meta.env.DEV) {
      return event;
    }

    // Filter out known issues
    if (
      event.exception?.values?.[0]?.value?.includes(
        'ResizeObserver loop limit exceeded'
      )
    ) {
      return null;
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
