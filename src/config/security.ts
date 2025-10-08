/**
 * Security Configuration for Production
 *
 * Contains security headers, CSP policies, and production security settings
 */

import { logger } from '../utils/logger.js';

// Content Security Policy Configuration
export const cspConfig = {
  'default-src': ["'self'"],
  'script-src': [
    "'self'",
    "'unsafe-inline'", // Required for Astro hydration
    "'unsafe-eval'", // May be needed for some third-party libraries
    'https://browser.sentry-cdn.com',
    'https://js.sentry-cdn.com',
  ],
  'style-src': [
    "'self'",
    "'unsafe-inline'", // Required for Astro component styles
    'https://fonts.googleapis.com',
  ],
  'img-src': ["'self'", 'data:', 'https:', 'blob:'],
  'font-src': ["'self'", 'https://fonts.gstatic.com'],
  'connect-src': [
    "'self'",
    'https://*.sentry.io',
    'https://vitals.vercel-analytics.com',
  ],
  'frame-src': ["'none'"],
  'object-src': ["'none'"],
  'base-uri': ["'self'"],
  'form-action': ["'self'"],
  'frame-ancestors': ["'none'"],
  'upgrade-insecure-requests': [],
};

// Security Headers Configuration
export const securityHeaders = {
  // Force HTTPS
  'Strict-Transport-Security': 'max-age=31536000; includeSubDomains; preload',

  // Prevent clickjacking
  'X-Frame-Options': 'DENY',

  // Prevent MIME type sniffing
  'X-Content-Type-Options': 'nosniff',

  // XSS Protection
  'X-XSS-Protection': '1; mode=block',

  // Referrer Policy
  'Referrer-Policy': 'strict-origin-when-cross-origin',

  // Permissions Policy
  'Permissions-Policy': [
    'accelerometer=()',
    'camera=()',
    'geolocation=()',
    'gyroscope=()',
    'magnetometer=()',
    'microphone=()',
    'payment=()',
    'usb=()',
  ].join(', '),

  // Content Security Policy
  'Content-Security-Policy': Object.entries(cspConfig)
    .map(([directive, sources]) => `${directive} ${sources.join(' ')}`)
    .join('; '),
};

// Environment Variable Validation
// Note: Variables in astro:env schema (PUBLIC_SENTRY_DSN, SENTRY_AUTH_TOKEN, etc.)
// are validated by Astro's built-in validateSecrets. This only checks build-time
// variables that cannot be managed by astro:env (e.g., Sentry CLI configuration).
export const requiredEnvVars = ['SENTRY_ORG', 'SENTRY_PROJECT'] as const;

// Sensitive variables are now managed by astro:env with 'secret' access
// This check remains for legacy compatibility
export const sensitiveEnvVars = [] as const;

/**
 * Validate that all required environment variables are present
 */
export function validateEnvironment(): { valid: boolean; missing: string[] } {
  const missing: string[] = [];

  for (const envVar of requiredEnvVars) {
    if (!process.env[envVar]) {
      missing.push(envVar);
    }
  }

  return {
    valid: missing.length === 0,
    missing,
  };
}

/**
 * Check for accidentally exposed sensitive environment variables
 */
export function checkSensitiveExposure(): { safe: boolean; exposed: string[] } {
  const exposed: string[] = [];

  // Check if sensitive vars are accidentally exposed in public env
  for (const envVar of sensitiveEnvVars) {
    const publicVar = `PUBLIC_${envVar}`;
    if (process.env[publicVar]) {
      exposed.push(publicVar);
    }
  }

  return {
    safe: exposed.length === 0,
    exposed,
  };
}

/**
 * Security audit for development
 */
export function runSecurityAudit() {
  const envValidation = validateEnvironment();
  const sensitiveCheck = checkSensitiveExposure();

  const results = {
    environment: envValidation,
    sensitiveData: sensitiveCheck,
    timestamp: new Date().toISOString(),
  };

  if (!envValidation.valid) {
    logger.warn(
      {
        type: 'environment_validation',
        missing: envValidation.missing,
        required: requiredEnvVars,
        severity: 'medium',
        impact: 'feature_disabled',
      },
      'Missing required environment variables'
    );
  }

  if (!sensitiveCheck.safe) {
    logger.error(
      {
        type: 'sensitive_data_exposure',
        exposed: sensitiveCheck.exposed,
        severity: 'critical',
        component: 'security',
        operation: 'environment_audit',
      },
      'Sensitive data exposed in public environment'
    );
  }

  if (envValidation.valid && sensitiveCheck.safe) {
    // Environment validation passed
  }

  return results;
}
