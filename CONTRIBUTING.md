# Contributing to PretaFit CR

Welcome to PretaFit CR! This guide will help you set up your development environment and contribute effectively to our enterprise-grade fitness website.

## 🚀 Quick Start

### Prerequisites

- **Node.js**: v18+ recommended
- **npm**: v9+ (comes with Node.js)
- **Git**: Latest version

### Development Setup

1. **Clone the repository:**

   ```bash
   git clone https://github.com/owner/pretafitcr.git
   cd pretafitcr
   ```

2. **Install dependencies:**

   ```bash
   npm install
   npx playwright install --with-deps  # Install E2E test browsers
   ```

3. **Configure environment (optional):**

   ```bash
   cp .env.example .env
   # Edit .env with your local configuration
   ```

   > **📖 See**: [Environment Variables Guide](docs/environment-variables-guide.md) for complete documentation on the `astro:env` system.

   **Most features work without environment variables** - the app has sensible defaults. Configure only if you need:
   - Sentry error tracking
   - Search engine verification

4. **Start development server:**

   ```bash
   npm run dev
   ```

   The site will be available at `http://localhost:4321`

5. **Verify setup:**
   ```bash
   npm run bulletproof  # Runs all quality checks
   ```

## 🧪 Testing Strategy

PretaFit uses a dual testing strategy with split coverage thresholds:

### Test Types

- **Unit Tests**: Business logic in `src/utils/` (80%+ coverage required)
- **E2E Tests**: User workflows and UI components (185+ tests)
- **Accessibility Tests**: WCAG 2.1 AA compliance validation

### Running Tests

```bash
# Unit tests (fast feedback)
npm run test:unit

# E2E tests (comprehensive validation)
npm run test:e2e

# Accessibility tests
npm run test:a11y

# Coverage report
npm run test:coverage

# All tests
npm run test:all
```

### Writing Tests

#### Unit Tests (`src/utils/__tests__/`)

```typescript
// Example: accessibility.test.ts
import { validateEmail } from '../accessibility';

describe('validateEmail', () => {
  test('validates correct email format', () => {
    const result = validateEmail('user@example.com');
    expect(result.valid).toBe(true);
  });

  test('rejects invalid email format', () => {
    const result = validateEmail('invalid-email');
    expect(result.valid).toBe(false);
    expect(result.message).toContain('válido');
  });
});
```

#### E2E Tests (`tests/e2e/`)

```typescript
// Example: forms.spec.ts
import { test, expect } from '@playwright/test';

test('user can submit contact form', async ({ page }) => {
  await page.goto('/contacto');

  await page.fill('#name', 'Test User');
  await page.fill('#email', 'test@example.com');
  await page.fill('#message', 'Hello PretaFit!');

  await page.click('#submit');
  await expect(page.locator('.success')).toBeVisible();
});
```

### Coverage Requirements

- **Utils (`src/utils/`)**: 80%+ statement, branch, function, and line coverage
- **Components**: 0% unit coverage (E2E covered only)
- **Pages**: 0% unit coverage (E2E covered only)

## 🔧 Development Workflow

### Bulletproof Workflow

We use a "bulletproof" development workflow that ensures code quality:

```bash
npm run bulletproof
```

This command runs:

1. **Format**: `prettier --write .` (code formatting)
2. **Check**: `astro check` (TypeScript and Astro validation)
3. **Lint**: `eslint . --fix` (code quality rules)
4. **Test**: `vitest run` (unit tests)

### Pre-commit Hooks

Husky automatically runs the bulletproof workflow before each commit:

```bash
# This runs automatically on commit
npm run bulletproof
```

### Branch Naming

- **Feature**: `feature/add-new-component`
- **Bug Fix**: `fix/correct-form-validation`
- **Documentation**: `docs/update-api-docs`
- **Testing**: `test/add-accessibility-tests`

### Commit Messages

Follow conventional commits:

```bash
# Features
feat: add web vitals monitoring integration

# Bug fixes
fix: correct form validation error messages

# Documentation
docs: update API documentation for logger utility

# Tests
test: add comprehensive accessibility test suite

# Configuration
config: update vitest coverage thresholds
```

## 📋 Code Review Checklist

### Before Submitting PR

- [ ] **All tests pass**: `npm run bulletproof` succeeds
- [ ] **Coverage requirements met**: Utils maintain 80%+ coverage
- [ ] **TypeScript compliance**: No TypeScript errors with strict mode
- [ ] **ESLint compliance**: No linting errors or suppressions added
- [ ] **Documentation updated**: If adding new features or changing APIs
- [ ] **Accessibility considered**: WCAG 2.1 AA compliance maintained
- [ ] **Performance considered**: No unnecessary bundle size increases

### Code Quality Standards

#### TypeScript

```typescript
// ✅ Good: Strict typing
interface UserData {
  name: string;
  email: string;
  phone?: string;
}

function validateUser(data: UserData): ValidationResult {
  // Implementation with proper error handling
}

// ❌ Poor: Any types or loose typing
function validateUser(data: any): any {
  // Avoid this pattern
}
```

#### Accessibility

```typescript
// ✅ Good: Accessible form validation
function showError(field: HTMLElement, message: string) {
  const errorElement = document.createElement('div');
  errorElement.setAttribute('role', 'alert');
  errorElement.setAttribute('aria-live', 'polite');
  errorElement.textContent = message;

  field.setAttribute('aria-describedby', 'error-' + field.id);
  field.setAttribute('aria-invalid', 'true');
}

// ❌ Poor: Inaccessible error display
function showError(field: HTMLElement, message: string) {
  alert(message); // Not accessible
}
```

#### Performance

```typescript
// ✅ Good: Optimized imports
import { logger } from '@/utils/logger';

// ❌ Poor: Import entire library
import * as utils from '@/utils';
```

### Testing Standards

- **Unit Tests**: Focus on business logic, edge cases, and error handling
- **E2E Tests**: Test complete user workflows from user perspective
- **Accessibility**: Include axe-core checks in all E2E tests
- **Cross-Browser**: Validate in Chrome, Firefox, and Safari

## 🏗️ Architecture Guidelines

### File Organization

```
src/
├── components/          # Astro components (E2E tested)
├── layouts/            # Page layouts (E2E tested)
├── pages/              # Route pages (E2E tested)
├── utils/              # Business logic (unit tested, 80%+ coverage)
│   ├── accessibility.ts
│   ├── logger.ts
│   ├── webVitals.ts
│   └── __tests__/
├── content/            # Content collections
└── data/               # Static data files

tests/
├── accessibility/      # A11y-specific E2E tests
└── e2e/               # User workflow E2E tests

docs/
├── api/               # API documentation
├── adr/               # Architecture Decision Records
└── *.md               # Guides and documentation
```

### Adding New Features

1. **Create ADR**: Document architectural decisions in `docs/adr/`
2. **Write Tests First**: Start with tests (TDD approach)
3. **Implement Feature**: Follow existing patterns and conventions
4. **Update Documentation**: API docs, guides, and README as needed
5. **Validate Accessibility**: Ensure WCAG 2.1 AA compliance

### Third-Party Dependencies

- **Minimize Dependencies**: Only add if essential
- **Security**: Run `npm audit` and check Snyk reports
- **Bundle Size**: Consider impact on performance budgets
- **TypeScript Support**: Prefer libraries with native TypeScript support

## 🔍 Debugging

### Unit Test Debugging

```bash
# Run tests in watch mode
npm run test:ui

# Debug specific test file
npx vitest run src/utils/__tests__/logger.test.ts

# Run with coverage
npm run test:coverage
```

### E2E Test Debugging

```bash
# Run with browser UI
npm run test:e2e:ui

# Run in headed mode (see browser)
npm run test:e2e:headed

# Debug specific test
npx playwright test tests/e2e/forms.spec.ts --debug
```

### Performance Debugging

```bash
# Check bundle size
npm run build && npx astro build --mode=analyze

# Run Lighthouse locally
npm install -g @lhci/cli
lhci autorun
```

## 📚 Resources

### Internal Documentation

- [Testing Strategy Guide](docs/testing-strategy.md)
- [API Documentation](docs/api/)
- [Architecture Decision Records](docs/adr/)
- [Performance Monitoring Guide](docs/performance-monitoring-guide.md)

### External Resources

- [Astro Documentation](https://docs.astro.build/)
- [Playwright Testing](https://playwright.dev/)
- [Vitest Testing Framework](https://vitest.dev/)
- [WCAG 2.1 Guidelines](https://www.w3.org/WAI/WCAG21/quickref/)

## 🆘 Getting Help

### Common Issues

**Tests Failing:**

```bash
# Clear cache and reinstall
rm -rf node_modules package-lock.json
npm install
npm run bulletproof
```

**TypeScript Errors:**

```bash
# Check Astro integration
npm run check
```

**Coverage Issues:**

```bash
# Check specific utility coverage
npm run test:coverage -- src/utils/yourFile.ts
```

### Support Channels

- **GitHub Issues**: Bug reports and feature requests
- **Discussions**: Questions and community support
- **Code Review**: Submit PRs for feedback

## 📦 Dependency Management

### Updating Dependencies

**Check for updates:**

```bash
npx npm-check-updates
```

**Update all dependencies:**

```bash
npx npm-check-updates -u
npm install
npm run bulletproof  # Run full test suite
```

### Update Strategy

**Patch Updates (0.0.X):** Safe to apply immediately

- Bug fixes and minor improvements
- Update weekly or as needed

**Minor Updates (0.X.0):** Test before applying

- New features and improvements
- Run full test suite to verify compatibility
- Update monthly or quarterly

**Major Updates (X.0.0):** Requires migration planning

- Breaking changes possible
- Review changelogs and migration guides
- Test thoroughly in development
- Schedule during low-activity periods

### Security Audits

**Run security audit:**

```bash
npm audit
npm audit --production  # Production dependencies only
```

**Fix vulnerabilities:**

```bash
npm audit fix  # Automatic fixes
npm audit fix --force  # Force major version updates
```

**Continuous monitoring:**

- GitHub Dependabot: Automatic PRs for security updates
- CI/CD pipeline: Audit runs on every commit
- Production gate: Zero HIGH vulnerabilities required

### Current Dependency Status

Last updated: **October 7, 2025**

- ✅ All dependencies at latest stable versions
- ✅ Zero security vulnerabilities
- ✅ 11 production dependencies
- ✅ 19 development dependencies

**Core Packages:**

- Astro 5.14.1, TypeScript 5.9.3
- Vitest 3.2.4, Playwright 1.56.0
- ESLint 9.37.0, Prettier 3.6.2

**Monitoring & Logging:**

- Sentry 10.18.0, Pino 10.0.0
- Web Vitals 5.1.0

---

## 🎯 Project Goals

PretaFit CR is an enterprise-grade fitness website with:

- **96.03% Utils Coverage**: Comprehensive unit testing for business logic
- **185+ E2E Tests**: Complete user workflow validation
- **WCAG 2.1 AA Compliance**: Accessibility-first development
- **Performance Optimized**: Core Web Vitals monitoring and budgets
- **Security Focused**: Automated vulnerability scanning and CSP headers
- **CI/CD Quality Gates**: Automated quality assurance and deployment

Thank you for contributing to PretaFit CR! 🏋️‍♀️💪
