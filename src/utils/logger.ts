/**
 * Centralized Logging Utility using Pino with Sentry Integration
 *
 * Provides production-grade structured logging with excellent performance.
 * Automatically creates Sentry breadcrumbs for all log entries, providing
 * rich context when errors are captured.
 *
 * Usage:
 * ```typescript
 * import { logger } from './utils/logger';
 *
 * logger.info('Application started');
 * logger.error({ err: error }, 'Operation failed');
 * logger.debug({ userId: 123 }, 'User action');
 * logger.warn('Deprecated feature used');
 * ```
 *
 * Features:
 * - Structured logging with JSON output in production
 * - Pretty colored output in development (pino-pretty)
 * - Automatic Sentry breadcrumb creation for all logs
 * - Browser-safe fallback for client-side code
 * - Compatible with both server and client contexts
 *
 * @module logger
 */

import * as Sentry from '@sentry/astro';

/**
 * Determine if we're in development mode
 */
const isDevelopment =
  import.meta.env?.DEV ?? process.env.NODE_ENV !== 'production';

/**
 * Initialize server-side Pino logger with Sentry integration
 * Uses dynamic import to keep Pino server-only
 */
let serverLogger: Logger | null = null;

if (typeof window === 'undefined') {
  // Server-side: Use Pino with Sentry breadcrumbs
  // Dynamic import for server-only code
  const pinoModule = await import('pino');
  // @ts-expect-error - pino module structure varies between versions
  const pino = pinoModule.default || pinoModule;

  serverLogger = pino({
    level: isDevelopment ? 'debug' : 'info',

    // Use pino-pretty transport in development for colored output
    transport: isDevelopment
      ? {
          target: 'pino-pretty',
          options: {
            colorize: true,
            translateTime: 'HH:MM:ss Z',
            ignore: 'pid,hostname',
          },
        }
      : undefined, // Production uses default JSON output

    // Base configuration
    base: {
      env: isDevelopment ? 'development' : 'production',
    },

    // Format timestamps
    timestamp: pino.stdTimeFunctions.isoTime,

    // Integrate with Sentry via hooks
    hooks: {
      logMethod(
        inputArgs: unknown[],
        method: {
          name: string;
          apply: (thisArg: unknown, argArray: unknown[]) => void;
        }
      ) {
        const [obj, msg] = inputArgs;

        // Determine Sentry breadcrumb level
        const sentryLevel =
          method.name === 'error'
            ? 'error'
            : method.name === 'warn'
              ? 'warning'
              : 'info';

        // Extract message and data
        const message =
          typeof msg === 'string'
            ? msg
            : typeof obj === 'string'
              ? obj
              : 'Log entry';
        const data = typeof obj === 'object' && obj !== null ? obj : {};

        // Create Sentry breadcrumb for this log
        Sentry.addBreadcrumb({
          category: 'log',
          level: sentryLevel,
          message: message,
          data: data,
        });

        // Call original log method
        return method.apply(this, inputArgs);
      },
    },
  }) as Logger;
}

/**
 * Logger interface with common logging methods
 */
export interface Logger {
  /**
   * Log informational messages
   * @param obj - Optional object with additional context
   * @param msg - Log message
   */
  info: (obj?: object | string, msg?: string) => void;

  /**
   * Log error messages
   * @param obj - Optional object with error context
   * @param msg - Error message
   */
  error: (obj?: object | string, msg?: string) => void;

  /**
   * Log warning messages
   * @param obj - Optional object with warning context
   * @param msg - Warning message
   */
  warn: (obj?: object | string, msg?: string) => void;

  /**
   * Log debug messages (only in development)
   * @param obj - Optional object with debug context
   * @param msg - Debug message
   */
  debug: (obj?: object | string, msg?: string) => void;

  /**
   * Generic log method
   * @param obj - Optional object with context
   * @param msg - Log message
   */
  log: (obj?: object | string, msg?: string) => void;
}

/**
 * Browser-safe fallback logger
 * Uses Sentry directly since Pino is Node.js only
 */
const browserLogger: Logger = {
  info: (obj?: object | string, msg?: string) => {
    const message =
      typeof msg === 'string' ? msg : typeof obj === 'string' ? obj : 'Info';
    const data = typeof obj === 'object' && obj !== null ? obj : {};
    Sentry.addBreadcrumb({
      category: 'log',
      level: 'info',
      message,
      data,
    });
  },

  error: (obj?: object | string, msg?: string) => {
    const message =
      typeof msg === 'string'
        ? msg
        : typeof obj === 'string'
          ? obj
          : 'Error occurred';
    const data = typeof obj === 'object' && obj !== null ? obj : {};

    // Create breadcrumb first, then capture exception
    Sentry.addBreadcrumb({
      category: 'log',
      level: 'error',
      message,
      data,
    });
    Sentry.captureException(new Error(message));
  },

  warn: (obj?: object | string, msg?: string) => {
    const message =
      typeof msg === 'string' ? msg : typeof obj === 'string' ? obj : 'Warning';
    const data = typeof obj === 'object' && obj !== null ? obj : {};
    Sentry.addBreadcrumb({
      category: 'log',
      level: 'warning',
      message,
      data,
    });
  },

  debug: (obj?: object | string, msg?: string) => {
    // Debug logs are typically not sent to Sentry in production
    if (isDevelopment) {
      const message =
        typeof msg === 'string' ? msg : typeof obj === 'string' ? obj : 'Debug';
      Sentry.addBreadcrumb({
        category: 'log',
        level: 'debug',
        message,
      });
    }
  },

  log: (obj?: object | string, msg?: string) => {
    const message =
      typeof msg === 'string' ? msg : typeof obj === 'string' ? obj : 'Log';
    const data = typeof obj === 'object' && obj !== null ? obj : {};
    Sentry.addBreadcrumb({
      category: 'log',
      level: 'info',
      message,
      data,
    });
  },
};

/**
 * Exported logger instance
 *
 * Use this instance throughout the application for consistent logging.
 * Automatically creates Sentry breadcrumbs for error context.
 *
 * Server-side: Uses Pino with pretty printing in dev and JSON in production
 * Client-side: Uses Sentry breadcrumbs directly
 *
 * @example
 * ```typescript
 * // Simple message
 * logger.info('Server started');
 *
 * // With context object
 * logger.error({ err: error, userId: 123 }, 'Failed to process request');
 *
 * // Debug information (only shown in development)
 * logger.debug({ requestId: 'abc123' }, 'Processing request');
 * ```
 */
export const logger: Logger = serverLogger || browserLogger;

/**
 * Default export for convenience
 */
export default logger;
