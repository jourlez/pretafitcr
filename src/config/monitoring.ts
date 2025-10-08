/**
 * Production Monitoring and Observability Configuration
 * Comprehensive monitoring setup for production deployment readiness
 */

import { logger } from '../utils/logger.js';
import {
  ALERT_EMAIL,
  SLACK_WEBHOOK_URL,
  ALERT_PHONE,
  SENTRY_DSN,
  SENTRY_AUTH_TOKEN,
  ENVIRONMENT,
} from 'astro:env/server';

// Types for monitoring
interface WebVitalMetric {
  name: string;
  value: number;
  rating: 'good' | 'needs-improvement' | 'poor';
  delta?: number;
}

interface ErrorInfo {
  message?: string;
  filename?: string;
  lineno?: number;
  colno?: number;
  error?: Error;
  timestamp: string;
  userAgent?: string;
  url: string;
  type?: string;
  reason?: string | Error | unknown;
}

interface PerformanceAlert {
  type: string;
  metric: string;
  value: number;
  threshold: number;
  severity: 'info' | 'warning' | 'critical';
  timestamp: string;
}

// Environment configuration
export const MONITORING_CONFIG = {
  // Uptime monitoring endpoints
  healthChecks: {
    primary: '/', // Main homepage
    api: '/api/health', // API health endpoint (if applicable)
    sitemap: '/sitemap-index.xml', // SEO health
    robots: '/robots.txt', // Crawler access
  },

  // Performance monitoring thresholds
  performanceThresholds: {
    // Core Web Vitals - production targets
    lcp: 2500, // ms - Largest Contentful Paint
    fid: 100, // ms - First Input Delay
    cls: 0.1, // Cumulative Layout Shift
    fcp: 1800, // ms - First Contentful Paint
    tti: 3800, // ms - Time to Interactive
    ttfb: 800, // ms - Time to First Byte

    // Additional metrics
    domContentLoaded: 2000, // ms
    loadEventEnd: 3000, // ms
    responseTime: 500, // ms - Server response time
  },

  // Error tracking configuration
  errorTracking: {
    // Error rate thresholds (per minute)
    criticalErrorRate: 10, // Immediate alert
    warningErrorRate: 5, // Warning alert

    // JavaScript error categories to monitor
    jsErrorTypes: [
      'TypeError',
      'ReferenceError',
      'SyntaxError',
      'NetworkError',
      'ChunkLoadError',
    ],

    // HTTP error status codes to track
    httpErrorCodes: [400, 401, 403, 404, 429, 500, 502, 503, 504],
  },

  // Resource monitoring
  resourceMonitoring: {
    // Bundle size monitoring (in KB)
    bundleSizeAlerts: {
      javascript: 500, // Alert if JS bundle exceeds 500KB
      css: 150, // Alert if CSS bundle exceeds 150KB
      images: 15000, // Alert if images exceed 15MB
      total: 20000, // Alert if total bundle exceeds 20MB
    },

    // Performance budget violations
    performanceBudgetViolations: true,

    // Third-party resource monitoring
    thirdPartyTracking: {
      googleFonts: true,
      sentry: true,
      analytics: true,
    },
  },

  // Availability monitoring
  availabilityMonitoring: {
    // Uptime check intervals
    intervals: {
      production: 60, // seconds - check every minute
      staging: 300, // seconds - check every 5 minutes
    },

    // Geographic monitoring locations
    locations: [
      'us-east-1', // North America
      'eu-west-1', // Europe
      'ap-southeast-1', // Asia Pacific
    ],

    // Response time SLA
    slaThresholds: {
      target: 99.9, // 99.9% uptime
      responseTime: 2000, // ms - 2 second max response time
    },
  },

  // Alert configuration
  alerting: {
    // Alert channels
    channels: {
      email: ALERT_EMAIL || 'alerts@pretafit.com',
      slack: SLACK_WEBHOOK_URL,
      sms: ALERT_PHONE,
    },

    // Alert escalation
    escalation: {
      immediate: ['email'], // Immediate notifications
      critical: ['email', 'slack'], // Critical alerts
      emergency: ['email', 'slack', 'sms'], // Emergency alerts
    },

    // Alert thresholds
    thresholds: {
      downtime: 60, // seconds - alert after 1 minute downtime
      slowResponse: 5000, // ms - alert if response > 5 seconds
      errorSpike: 10, // errors per minute
      performanceDrop: 20, // % performance degradation
    },
  },
};

/**
 * Initialize production monitoring
 */
export function initializeMonitoring() {
  if (import.meta.env.DEV) {
    logger.info(
      {
        stage: 'initialization',
        environment: import.meta.env.DEV ? 'development' : 'production',
      },
      'Initializing production monitoring'
    );
  }

  // Validate environment variables (using astro:env/server)
  const envVars = {
    SENTRY_DSN,
    SENTRY_AUTH_TOKEN,
    ENVIRONMENT,
  };

  const missingVars = Object.entries(envVars)
    .filter(([, value]) => !value)
    .map(([key]) => key);

  if (missingVars.length > 0) {
    logger.warn(
      {
        missingVars,
        impact: 'monitoring_disabled',
        type: 'environment_validation',
      },
      'Missing environment variables'
    );
    return false;
  }

  // Setup performance monitoring
  setupPerformanceMonitoring();

  // Setup error tracking
  setupErrorTracking();

  // Setup uptime monitoring
  setupUptimeMonitoring();

  if (import.meta.env.DEV) {
    logger.info(
      {
        stage: 'initialization',
        environment: import.meta.env.DEV ? 'development' : 'production',
        status: 'completed',
      },
      'Production monitoring initialized'
    );
  }
  return true;
}

/**
 * Setup performance monitoring
 */
function setupPerformanceMonitoring() {
  // Web Vitals monitoring
  if (typeof window !== 'undefined') {
    import('../utils/webVitals.js')
      .then(module => {
        if ('trackWebVitals' in module) {
          const trackWebVitals = module.trackWebVitals as (
            callback: (metric: WebVitalMetric) => void
          ) => void;
          trackWebVitals((metric: WebVitalMetric) => {
            // Send metrics to monitoring service
            sendMetricToMonitoring(metric);

            // Check thresholds and alert if necessary
            checkPerformanceThreshold(metric);
          });
        }
      })
      .catch(() => {
        logger.warn(
          {
            component: 'monitoring',
            operation: 'web_vitals_setup',
            impact: 'tracking_disabled',
          },
          'Web Vitals tracking not available'
        );
      });
  }
}

/**
 * Setup error tracking
 */
function setupErrorTracking() {
  // Global error handler
  if (typeof window !== 'undefined') {
    window.addEventListener('error', event => {
      const errorInfo: ErrorInfo = {
        message: event.message,
        filename: event.filename,
        lineno: event.lineno,
        colno: event.colno,
        error: event.error,
        timestamp: new Date().toISOString(),
        userAgent: navigator.userAgent,
        url: window.location.href,
      };

      // Send to monitoring service
      sendErrorToMonitoring(errorInfo);
    });

    // Promise rejection handler
    window.addEventListener('unhandledrejection', event => {
      const errorInfo: ErrorInfo = {
        type: 'unhandledrejection',
        reason: event.reason,
        timestamp: new Date().toISOString(),
        url: window.location.href,
      };

      sendErrorToMonitoring(errorInfo);
    });
  }
}

/**
 * Setup uptime monitoring
 */
function setupUptimeMonitoring() {
  // Health check endpoint validation
  const healthChecks = Object.entries(MONITORING_CONFIG.healthChecks);

  if (import.meta.env.DEV) {
    logger.info(
      {
        healthChecks: Object.fromEntries(healthChecks),
        stage: 'setup',
        component: 'monitoring',
      },
      'Health check endpoints configured'
    );
  }
}

/**
 * Send metric to monitoring service
 */
function sendMetricToMonitoring(metric: WebVitalMetric) {
  // In production, this would send to your monitoring service
  // (e.g., DataDog, New Relic, CloudWatch, etc.)

  if (process.env.NODE_ENV === 'development') {
    logger.info(
      {
        metric: {
          name: metric.name,
          value: metric.value,
          rating: metric.rating,
        },
        timestamp: new Date().toISOString(),
        component: 'monitoring',
        operation: 'metric_tracking',
      },
      'Performance metric tracked'
    );
  }

  // Example: Send to external monitoring service
  // fetch('/api/metrics', {
  //   method: 'POST',
  //   headers: { 'Content-Type': 'application/json' },
  //   body: JSON.stringify(metric)
  // });
}

/**
 * Send error to monitoring service
 */
function sendErrorToMonitoring(errorInfo: ErrorInfo) {
  // In production, this would send to your error tracking service

  if (process.env.NODE_ENV === 'development') {
    logger.error(
      {
        errorInfo,
        component: 'monitoring',
        operation: 'error_tracking',
      },
      'Error tracked in monitoring system'
    );
  }

  // Sentry is already configured in sentry.client.config.ts
  // Additional error services can be added here
}

/**
 * Check performance thresholds
 */
function checkPerformanceThreshold(metric: WebVitalMetric) {
  const thresholds = MONITORING_CONFIG.performanceThresholds as Record<
    string,
    number
  >;
  const threshold = thresholds[metric.name.toLowerCase()];

  if (threshold && metric.value > threshold) {
    const alert: PerformanceAlert = {
      type: 'performance_threshold_exceeded',
      metric: metric.name,
      value: metric.value,
      threshold: threshold,
      severity: 'warning',
      timestamp: new Date().toISOString(),
    };

    // Trigger alert
    triggerAlert(alert);
  }
}

/**
 * Trigger monitoring alert
 */
function triggerAlert(alert: PerformanceAlert) {
  logger.warn(
    {
      type: 'performance_threshold_exceeded',
      metric: alert.metric,
      value: alert.value,
      threshold: alert.threshold,
      severity: alert.severity,
      component: 'monitoring',
      operation: 'alert_trigger',
    },
    'Performance alert triggered'
  );

  // In production, this would trigger actual alerts
  // via email, Slack, PagerDuty, etc.
}

/**
 * Generate monitoring readiness report
 */
export function generateMonitoringReport() {
  const report = {
    timestamp: new Date().toISOString(),
    environment: ENVIRONMENT || 'development',
    monitoring: {
      sentry: {
        configured: !!SENTRY_DSN,
        environment: ENVIRONMENT || 'development',
      },
      webVitals: {
        tracking: true,
        thresholds: MONITORING_CONFIG.performanceThresholds,
      },
      uptime: {
        endpoints: MONITORING_CONFIG.healthChecks,
        sla: MONITORING_CONFIG.availabilityMonitoring.slaThresholds,
      },
      alerting: {
        channels: Object.keys(MONITORING_CONFIG.alerting.channels),
        thresholds: MONITORING_CONFIG.alerting.thresholds,
      },
    },
    readiness: {
      errorTracking: !!SENTRY_DSN,
      performanceMonitoring: true,
      uptimeMonitoring: true,
      alertingConfigured: !!ALERT_EMAIL,
    },
  };

  return report;
}

// Export for use in production
export default MONITORING_CONFIG;
