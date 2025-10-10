import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    environment: 'happy-dom',
    globals: true,
    // Suppress Happy DOM fetch errors (ECONNREFUSED) during tests
    // These occur when Happy DOM tries to preload resources but don't affect test results
    onConsoleLog(log: string) {
      if (
        log.includes('ECONNREFUSED') ||
        log.includes('Failed to preload resource')
      ) {
        return false;
      }
    },
    coverage: {
      provider: 'v8',
      reporter: ['text', 'json', 'html'],
      exclude: [
        'node_modules/',
        'dist/',
        '.astro/',
        '**/*.config.*',
        '**/env.d.ts',
        '**/*.d.ts',
        'tests/**',
        'public/**',
        'scripts/**',
        '**/sw.js',
      ],
      thresholds: {
        // Global thresholds (realistic for Astro SSG architecture)
        // Set to 14% to account for Astro component templates (0% coverage is expected/correct)
        statements: 14, // Realistic with Astro components at 0%
        branches: 75, // Maintained for template code patterns
        functions: 65, // Maintained for mixed codebase
        lines: 14, // Realistic with Astro components at 0%

        // Enhanced per-directory thresholds - What actually matters!
        'src/utils/**/*.ts': {
          statements: 85, // Business logic - CRITICAL (currently 94.75% ✓)
          branches: 80, // Maintained high standard
          functions: 85, // Maintained for utility functions
          lines: 85, // Critical code coverage requirement
        },
        'src/components/**/*.astro': {
          statements: 0, // E2E covered
          branches: 0,
          functions: 0,
          lines: 0,
        },
        'src/pages/**/*.astro': {
          statements: 0, // E2E covered
          branches: 0,
          functions: 0,
          lines: 0,
        },
        'src/data/**/*.ts': {
          statements: 0, // Static data
          branches: 0,
          functions: 0,
          lines: 0,
        },
        'scripts/**/*.{js,cjs}': {
          statements: 0, // Build-time scripts, not runtime
          branches: 0,
          functions: 0,
          lines: 0,
        },
      },
    },
    include: ['src/**/*.{test,spec}.{js,ts}'],
    exclude: ['node_modules/', 'dist/', '.astro/'],
  },
});
