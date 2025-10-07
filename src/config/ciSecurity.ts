/**
 * CI/CD Security Configuration
 *
 * Specific security settings for automated pipelines
 */

export const CI_SECURITY_CONFIG = {
  // Vulnerability thresholds for CI/CD
  vulnerabilityThresholds: {
    critical: 0, // Zero tolerance for critical vulnerabilities
    high: 1, // Allow 1 high vulnerability (for gradual fixes)
    moderate: 5, // Allow 5 moderate vulnerabilities
    low: 20, // Allow 20 low vulnerabilities
  },

  // Allowed exceptions for CI environments
  allowedExceptions: {
    // Console statements allowed in specific files for debugging
    consoleExceptions: [
      'src/utils/debug.ts',
      'src/config/monitoring.ts',
      'public/sw.js',
      'scripts/*',
    ],

    // Development dependencies that may have vulnerabilities
    devDependencyExceptions: ['imagemin*', 'bin-build', 'playwright', 'vitest'],
  },

  // Security scan exclusions
  scanExclusions: {
    directories: [
      'node_modules',
      '.git',
      'dist',
      'coverage',
      'test-results',
      'playwright-report',
      '__tests__',
      'tests',
    ],

    filePatterns: ['*.test.*', '*.spec.*', '*.d.ts', 'coverage/**', 'dist/**'],
  },

  // Required security practices
  requiredPractices: {
    // Environment variable validation
    environmentValidation: true,

    // License compliance checking
    licenseCompliance: true,

    // Source code security scanning
    codeSecurityScan: true,

    // Dependency vulnerability scanning
    dependencyScanning: true,

    // Security headers validation
    securityHeadersCheck: true,
  },

  // CI-specific reporting
  reporting: {
    // Generate machine-readable reports
    jsonReport: true,

    // Generate human-readable summaries
    markdownSummary: true,

    // Upload artifacts to GitHub Actions
    uploadArtifacts: true,

    // Fail build on critical issues
    failOnCritical: true,

    // Warning threshold before failing
    warningThreshold: 10,
  },
};

/**
 * Get security configuration for current environment
 */
export function getSecurityConfig() {
  const isCI = process.env.CI === 'true';

  if (isCI) {
    return CI_SECURITY_CONFIG;
  }

  // Relaxed configuration for development
  return {
    ...CI_SECURITY_CONFIG,
    vulnerabilityThresholds: {
      critical: 1,
      high: 5,
      moderate: 15,
      low: 50,
    },
    reporting: {
      ...CI_SECURITY_CONFIG.reporting,
      failOnCritical: false,
    },
  };
}

/**
 * Validate security configuration
 */
export function validateSecurityConfig() {
  const config = getSecurityConfig();

  const issues = [];

  // Validate thresholds
  if (config.vulnerabilityThresholds.critical < 0) {
    issues.push('Critical vulnerability threshold cannot be negative');
  }

  // Validate required practices
  const requiredKeys = Object.keys(config.requiredPractices) as Array<
    keyof typeof config.requiredPractices
  >;
  const enabledPractices = requiredKeys.filter(
    key => config.requiredPractices[key]
  );

  if (enabledPractices.length < requiredKeys.length) {
    issues.push('All security practices should be enabled for production');
  }

  return {
    valid: issues.length === 0,
    issues,
    config,
  };
}

export default CI_SECURITY_CONFIG;
