import * as Sentry from '@sentry/astro';
import {
  SENTRY_DSN as SERVER_SENTRY_DSN,
  ENVIRONMENT,
  SENTRY_RELEASE as SERVER_SENTRY_RELEASE,
} from 'astro:env/server';

// Get environment variables (using astro:env/server)
const SENTRY_DSN = SERVER_SENTRY_DSN;
const NODE_ENV = ENVIRONMENT;
const SENTRY_RELEASE =
  SERVER_SENTRY_RELEASE || `pretafit-${new Date().toISOString()}`;
const IS_PRODUCTION = NODE_ENV === 'production';

// Initialize Sentry for server-side (Node.js)
Sentry.init({
  dsn: SENTRY_DSN,
  environment: NODE_ENV,
  release: SENTRY_RELEASE,
  // Adds request headers and IP for users
  sendDefaultPii: true,

  // Performance monitoring configuration
  tracesSampleRate: IS_PRODUCTION ? 0.1 : 1.0, // 10% in prod, 100% in dev
  profilesSampleRate: IS_PRODUCTION ? 0.1 : 1.0,

  // Error sampling (capture all errors)
  sampleRate: 1.0,

  // Debug mode (only in development)
  debug: !IS_PRODUCTION,

  // Error Filtering
  beforeSend(event, _hint) {
    // Skip in development
    if (NODE_ENV === 'development') {
      return event;
    }

    return event;
  },

  // Initial scope configuration
  initialScope: {
    tags: {
      component: 'astro-backend',
      runtime: 'node',
    },
  },

  // Server-specific integrations
  integrations: [
    // Console integration for capturing console logs
    Sentry.consoleIntegration({
      levels: IS_PRODUCTION ? ['error'] : ['error', 'warn', 'info'],
    }),
  ],
});
