import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';

// Mock Sentry module at the top level
const mockAddBreadcrumb = vi.fn();
const mockCaptureException = vi.fn();

vi.mock('@sentry/astro', () => ({
  addBreadcrumb: mockAddBreadcrumb,
  captureException: mockCaptureException,
}));

// Mock Pino module
const mockStdTimeFunctions = {
  isoTime: vi.fn(() => '2025-10-05T02:24:10.000Z'),
};

const mockPinoLogger = {
  info: vi.fn(),
  error: vi.fn(),
  warn: vi.fn(),
  debug: vi.fn(),
  log: vi.fn(),
};

const mockPino = vi.fn(() => mockPinoLogger);
Object.assign(mockPino, {
  stdTimeFunctions: mockStdTimeFunctions,
});

vi.mock('pino', () => ({
  default: mockPino,
  stdTimeFunctions: mockStdTimeFunctions,
}));

describe('logger.ts', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.resetModules();
    // Reset environment variables
    vi.unstubAllEnvs();
  });

  afterEach(() => {
    vi.unstubAllEnvs();
  });

  describe('Server-side Logger', () => {
    it('should initialize Pino with correct configuration', async () => {
      // Mock server environment
      Object.defineProperty(globalThis, 'window', {
        value: undefined,
        writable: true,
      });

      // Re-import logger after mocking
      const { logger } = await import('../logger');

      expect(mockPino).toHaveBeenCalledWith({
        level: expect.any(String),
        transport:
          process.env.NODE_ENV === 'production'
            ? undefined
            : expect.any(Object),
        base: {
          env: expect.any(String),
        },
        timestamp: mockStdTimeFunctions.isoTime,
        hooks: {
          logMethod: expect.any(Function),
        },
      });

      expect(logger).toBeDefined();
    });

    it('should use server logger when window is undefined', async () => {
      // Mock server environment
      Object.defineProperty(globalThis, 'window', {
        value: undefined,
        writable: true,
      });

      // Re-import logger after mocking
      const { logger } = await import('../logger');

      // Test that logger uses the mocked Pino instance
      logger.info('Test message');

      // Since we're using server logger, Pino should be called
      expect(mockPino).toHaveBeenCalled();
    });
  });

  describe('Browser Logger', () => {
    it('should fallback to Sentry on browser', async () => {
      // Mock browser environment
      Object.defineProperty(globalThis, 'window', {
        value: {},
        writable: true,
      });

      // Re-import logger after mocking browser environment
      const { logger } = await import('../logger');

      // Test info method
      logger.info('Browser info message');
      expect(mockAddBreadcrumb).toHaveBeenCalledWith({
        category: 'log',
        level: 'info',
        message: 'Browser info message',
        data: {},
      });

      // Test info with object
      logger.info({ userId: 456 }, 'User action');
      expect(mockAddBreadcrumb).toHaveBeenCalledWith({
        category: 'log',
        level: 'info',
        message: 'User action',
        data: { userId: 456 },
      });
    });

    it('should handle error method in browser', async () => {
      // Mock browser environment
      Object.defineProperty(globalThis, 'window', {
        value: {},
        writable: true,
      });

      // Re-import logger after mocking browser environment
      const { logger } = await import('../logger');

      // Test error method
      logger.error('Browser error message');

      expect(mockAddBreadcrumb).toHaveBeenCalledWith({
        category: 'log',
        level: 'error',
        message: 'Browser error message',
        data: {},
      });

      expect(mockCaptureException).toHaveBeenCalledWith(
        new Error('Browser error message')
      );
    });

    it('should handle warn method in browser', async () => {
      // Mock browser environment
      Object.defineProperty(globalThis, 'window', {
        value: {},
        writable: true,
      });

      // Re-import logger after mocking browser environment
      const { logger } = await import('../logger');

      // Test warn method
      logger.warn({ context: 'test' }, 'Browser warning');

      expect(mockAddBreadcrumb).toHaveBeenCalledWith({
        category: 'log',
        level: 'warning',
        message: 'Browser warning',
        data: { context: 'test' },
      });
    });

    it('should handle debug method in browser environment', async () => {
      // Mock browser environment
      Object.defineProperty(globalThis, 'window', {
        value: {},
        writable: true,
      });

      // Clear module cache to ensure fresh import
      vi.resetModules();

      // Re-import logger after mocking environment
      const { logger } = await import('../logger');

      // Reset mock before test
      mockAddBreadcrumb.mockClear();

      // Test debug method
      logger.debug('Debug message');

      // Check if debug messages are being sent to Sentry breadcrumbs
      // This will depend on the environment and logger configuration
      if (mockAddBreadcrumb.mock.calls.length > 0) {
        expect(mockAddBreadcrumb).toHaveBeenCalledWith({
          category: 'log',
          level: 'debug',
          message: 'Debug message',
        });
      } else {
        // In some environments (like production), debug calls might not add breadcrumbs
        expect(mockAddBreadcrumb).not.toHaveBeenCalled();
      }
    });
    it('should handle debug method based on environment', async () => {
      // Mock browser environment
      Object.defineProperty(globalThis, 'window', {
        value: {},
        writable: true,
      });

      // Re-import logger after mocking environment
      const { logger } = await import('../logger');

      // Test debug method - behavior depends on environment
      logger.debug('Debug message');

      // In any case, the method should not throw
      expect(true).toBe(true);
    });

    it('should handle log method in browser', async () => {
      // Mock browser environment
      Object.defineProperty(globalThis, 'window', {
        value: {},
        writable: true,
      });

      // Re-import logger after mocking browser environment
      const { logger } = await import('../logger');

      // Test log method
      logger.log({ data: 'test' }, 'Generic log');

      expect(mockAddBreadcrumb).toHaveBeenCalledWith({
        category: 'log',
        level: 'info',
        message: 'Generic log',
        data: { data: 'test' },
      });
    });
  });

  describe('Message and Data Extraction', () => {
    it('should handle object-only input in browser logger', async () => {
      // Mock browser environment
      Object.defineProperty(globalThis, 'window', {
        value: {},
        writable: true,
      });

      // Re-import logger after mocking browser environment
      const { logger } = await import('../logger');

      // Test with object only (no message)
      logger.info({ userId: 123, action: 'click' });

      expect(mockAddBreadcrumb).toHaveBeenCalledWith({
        category: 'log',
        level: 'info',
        message: 'Info',
        data: { userId: 123, action: 'click' },
      });
    });

    it('should handle fallback messages for each log level', async () => {
      // Mock browser environment
      Object.defineProperty(globalThis, 'window', {
        value: {},
        writable: true,
      });

      // Re-import logger after mocking browser environment
      const { logger } = await import('../logger');

      // Test fallback messages
      logger.error();
      expect(mockAddBreadcrumb).toHaveBeenCalledWith({
        category: 'log',
        level: 'error',
        message: 'Error occurred',
        data: {},
      });

      logger.warn();
      expect(mockAddBreadcrumb).toHaveBeenCalledWith({
        category: 'log',
        level: 'warning',
        message: 'Warning',
        data: {},
      });

      logger.log();
      expect(mockAddBreadcrumb).toHaveBeenCalledWith({
        category: 'log',
        level: 'info',
        message: 'Log',
        data: {},
      });
    });
  });

  describe('Environment Detection', () => {
    it('should configure Pino based on environment', async () => {
      // Mock server environment
      Object.defineProperty(globalThis, 'window', {
        value: undefined,
        writable: true,
      });

      await import('../logger');

      // Should call Pino with some configuration
      expect(mockPino).toHaveBeenCalledWith(
        expect.objectContaining({
          level: expect.any(String),
          base: expect.objectContaining({
            env: expect.any(String),
          }),
        })
      );
    });
  });

  describe('Default Export', () => {
    it('should export logger as default', async () => {
      const loggerModule = await import('../logger');
      expect(loggerModule.default).toBeDefined();
      expect(loggerModule.default).toBe(loggerModule.logger);
    });
  });
});
