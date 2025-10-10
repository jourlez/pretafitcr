# PretaFit CR - Enterprise-Grade Fitness Website

[![Coverage](https://img.shields.io/badge/utils%20coverage-94.43%25-brightgreen.svg)](https://github.com/owner/pretafitcr/actions)
[![Tests](https://img.shields.io/badge/tests-232%20unit%20+%20190%20e2e-brightgreen.svg)](https://github.com/owner/pretafitcr/actions)
[![Build Status](https://img.shields.io/badge/build-passing-brightgreen.svg)](https://github.com/owner/pretafitcr/actions)
[![TypeScript](https://img.shields.io/badge/typescript-5.9.3-blue.svg)](https://www.typescriptlang.org/)
[![Astro](https://img.shields.io/badge/astro-5.14.1-orange.svg)](https://astro.build/)
[![Accessibility](https://img.shields.io/badge/a11y-WCAG%202.1%20AA-green.svg)](https://www.w3.org/WAI/WCAG21/)

> Modern, high-performance fitness website for PretaFit Jacó, Costa Rica. Built with enterprise-grade standards featuring comprehensive testing, accessibility compliance, performance monitoring, and automated quality gates.

## 🚀 Quick Start

```bash
# Clone and setup
git clone https://github.com/owner/pretafitcr.git
cd pretafitcr
npm install
npx playwright install --with-deps  # Install E2E test browsers (required)

# Configure environment (optional for development)
cp .env.example .env                # Copy environment template
# Edit .env with your local configuration

# Development
npm run dev          # Start development server at http://localhost:4321
npm run bulletproof  # Run all quality checks (format + check + lint + test)

# Production
npm run build        # Build for production
npm run preview      # Preview production build
```

## 🧪 Testing Setup

### First Time Setup

After cloning the repository, install Playwright browsers for E2E testing:

```bash
npx playwright install --with-deps
```

This downloads Chromium, Firefox, and WebKit browsers (~300MB total) needed for cross-browser E2E tests.

**Why is this a separate step?**

- Browser binaries are not distributed via npm packages
- Different CI/CD environments may not require browsers
- Allows developers to control browser versions independently
- Prevents unnecessary downloads in environments that only run unit tests

**What gets installed?**

- Chromium (for Chrome testing)
- Firefox (for Firefox testing)
- WebKit (for Safari testing)
- System dependencies required by browsers

**Where are browsers installed?**

- macOS: `~/Library/Caches/ms-playwright/`
- Linux: `~/.cache/ms-playwright/`
- Windows: `%USERPROFILE%\AppData\Local\ms-playwright\`

### Running Tests

Once browsers are installed:

```bash
npm run test:e2e      # Run all E2E tests (235 tests)
npm run test:a11y     # Run accessibility tests only
```

See the Testing Strategy section below for complete testing documentation.

## 🏢 Enterprise Features

### 🔒 Security & Compliance

- **CSP Headers**: Content Security Policy implementation
- **Dependency Scanning**: Automated vulnerability monitoring with Dependabot
- **Security Audits**: npm audit + Snyk integration in CI/CD
- **License Compliance**: Automated license checking

### 📊 Monitoring & Observability

- **Sentry Integration**: Production error tracking with source maps
- **Core Web Vitals**: Real-time performance monitoring
- **Performance Budgets**: Lighthouse CI with automated enforcement
- **Structured Logging**: Pino logging with Sentry breadcrumbs

### 🧪 Quality Assurance

- **94.43% Utils Coverage**: Comprehensive unit testing for business logic
- **185+ E2E Tests**: Complete user workflow validation across browsers
- **Split Coverage Strategy**: 80%+ utils, E2E for components
- **Accessibility Testing**: WCAG 2.1 AA compliance with axe-core

### 🚀 Performance Optimization

- **Core Web Vitals Goals**: LCP < 2.5s, CLS < 0.1, INP < 200ms
- **Bundle Analysis**: Automated bundle size monitoring
- **Image Optimization**: WebP/AVIF with responsive sizing
- **Static Generation**: Astro's zero-JS by default approach

### 📖 Documentation & Governance

- **Architecture Decision Records**: Complete technical decision documentation
- **API Documentation**: Comprehensive utility function documentation
- **Testing Strategy Guide**: Clear guidelines for unit vs E2E testing
- **Contributing Guidelines**: Complete developer onboarding guide

### 🔄 CI/CD Automation

- **Quality Gates**: Automated code quality enforcement
- **Multi-Browser Testing**: Chrome, Firefox, Safari validation
- **Performance Budgets**: Lighthouse CI integration
- **Security Scanning**: CodeQL + Snyk vulnerability detection

## 🛠️ Technology Stack

### Core Framework

- **[Astro 5.14.1](https://astro.build/)**: Static site generation with islands architecture
- **[TypeScript 5.9.3](https://www.typescriptlang.org/)**: Strict type checking enabled
- **Modern Web Standards**: ES2022, CSS Grid, Web Components

### Testing Infrastructure

- **[Vitest](https://vitest.dev/)**: Unit testing with V8 coverage
- **[Playwright](https://playwright.dev/)**: Cross-browser E2E testing
- **[axe-core](https://github.com/dequelabs/axe-core)**: Accessibility testing
- **Split Coverage**: Per-directory threshold enforcement

### Performance & Monitoring

- **[web-vitals](https://github.com/GoogleChrome/web-vitals)**: Core Web Vitals tracking
- **[Sentry](https://sentry.io/)**: Error tracking and performance monitoring
- **[Lighthouse CI](https://github.com/GoogleChrome/lighthouse-ci)**: Automated performance audits
- **[Pino](https://getpino.io/)**: High-performance structured logging

### Quality Assurance

- **[ESLint](https://eslint.org/)**: Code quality and consistency
- **[Prettier](https://prettier.io/)**: Code formatting
- **[Husky](https://typicode.github.io/husky/)**: Git hooks for quality gates
- **Bulletproof Workflow**: Integrated quality pipeline

## 📊 Project Metrics

| Metric                | Value       | Target             |
| --------------------- | ----------- | ------------------ |
| **Utils Coverage**    | 94.43%      | 85%+               |
| **Unit Tests**        | 148 tests   | Comprehensive      |
| **E2E Tests**         | 185+ tests  | Complete workflows |
| **Performance Score** | 95%+        | 90%+               |
| **Accessibility**     | WCAG 2.1 AA | AA Compliant       |
| **Bundle Size**       | < 250KB JS  | < 300KB            |

## 🧪 Testing Strategy

PretaFit uses a **dual testing strategy** optimized for different code types:

### Unit Testing (94.43% Coverage)

```bash
npm run test:unit     # Fast feedback for business logic
npm run test:coverage # Coverage report with thresholds
```

- **Target**: `src/utils/` business logic (85%+ coverage required)
- **Tools**: Vitest + happy-dom + comprehensive mocking
- **Focus**: Pure functions, error handling, edge cases

### E2E Testing (185+ Tests)

```bash
npm run test:e2e      # Complete user workflow validation
npm run test:a11y     # Accessibility-focused tests
```

- **Target**: User workflows and UI components
- **Tools**: Playwright + axe-core across Chrome/Firefox/Safari
- **Focus**: Real user interactions, cross-browser compatibility

### Quality Gates

```bash
npm run bulletproof   # Format + Check + Lint + Test
npm run test:all      # Unit + Build + E2E comprehensive validation
```

## 🎯 Core Web Vitals Performance

| Metric                              | Current | Target  | Status |
| ----------------------------------- | ------- | ------- | ------ |
| **LCP** (Largest Contentful Paint)  | < 2.5s  | < 2.5s  | ✅     |
| **CLS** (Cumulative Layout Shift)   | < 0.1   | < 0.1   | ✅     |
| **INP** (Interaction to Next Paint) | < 200ms | < 200ms | ✅     |
| **FCP** (First Contentful Paint)    | < 1.8s  | < 1.8s  | ✅     |
| **TTFB** (Time to First Byte)       | < 800ms | < 800ms | ✅     |

## 📁 Project Structure

```
src/
├── components/          # Astro components (E2E tested)
│   ├── sections/       # Page sections
│   └── shared/         # Reusable components
├── layouts/            # Page layouts
├── pages/              # Route pages
├── utils/              # Business logic (94.43% unit coverage)
│   ├── accessibility.ts  # WCAG helpers (100% coverage)
│   ├── logger.ts         # Pino + Sentry (77% coverage)
│   ├── webVitals.ts      # Performance monitoring (97% coverage)
│   ├── formHandling.ts   # Form validation (100% coverage)
│   ├── imageOptimization.ts # Image processing (91% coverage)
│   └── lazyLoading.ts    # Progressive loading (96% coverage)
│   └── __tests__/        # Comprehensive unit tests
├── content/            # Content collections
└── data/               # Static data

tests/
├── accessibility/      # A11y E2E tests
└── e2e/               # User workflow tests

docs/
├── api/               # API documentation
├── adr/               # Architecture Decision Records
└── *.md               # Guides and documentation
```

## 🚦 Available Scripts

### Development

```bash
npm run dev             # Development server with HMR
npm run build           # Production build
npm run preview         # Preview production build
npm run check           # TypeScript + Astro validation
```

### Quality Assurance

```bash
npm run bulletproof     # Complete quality pipeline
npm run format          # Code formatting with Prettier
npm run lint            # ESLint with auto-fix
npm run test            # Unit tests
npm run test:coverage   # Coverage report with thresholds
```

### Testing

```bash
npm run test:unit       # Unit tests (business logic)
npm run test:e2e        # E2E tests (user workflows)
npm run test:a11y       # Accessibility tests
npm run test:all        # Complete test suite
```

### Advanced

```bash
npm run test:e2e:ui     # E2E tests with Playwright UI
npm run test:e2e:headed # E2E tests in headed mode
npm run test:ui         # Unit tests with Vitest UI
```

## � Deployment

PretaFit CR is deployed on **Netlify** with Git integration for automatic deployments.

### Quick Deploy

```bash
# Production deployment (Netlify auto-deploys on push to main)
git push origin main

# Netlify detects changes and automatically:
# 1. Runs npm ci (install dependencies)
# 2. Runs npm run build (builds site)
# 3. Deploys to production (https://pretafitcr.com)
# 4. Invalidates CDN cache
```

### Deployment Platform

- **🎯 Production**: Netlify → https://pretafitcr.com
- **🔄 Preview Deploys**: Automatic for all pull requests
- **📊 Dashboard**: https://app.netlify.com

### Features

- ✅ **Automatic Deployments**: Push to `main` triggers production deploy
- ✅ **Preview Deploys**: Every PR gets a unique preview URL
- ✅ **Instant Rollbacks**: One-click rollback to any previous deploy
- ✅ **Netlify Forms**: Native form handling with spam protection
- ✅ **Edge CDN**: Fast global content delivery
- ✅ **SSL**: Automatic HTTPS for custom domain

### Environment Variables

**Strategy**: All secrets managed in **GitHub Secrets** (not Netlify dashboard)

- **Location**: Repository → Settings → Secrets and variables → Actions
- **Access**: Netlify automatically uses these via GitHub integration
- **Benefits**: Single source of truth, easier updates, consistent across environments

**Required Secrets** (for production):

```bash
PUBLIC_SENTRY_DSN     # Client-side error tracking
SENTRY_DSN            # Server-side error tracking
SENTRY_AUTH_TOKEN     # Source map uploads
SENTRY_ORG=pretafit
SENTRY_PROJECT=pretafitcr
```

See **[Environment Variables Guide](docs/environment-variables-guide.md)** for complete setup instructions.

**Complete deployment documentation**:

- **[Netlify Setup TL;DR](docs/netlify-setup-tldr.md)**: 5-minute quick start ⭐ **Start Here**
- **[Netlify Setup Checklist](docs/netlify-setup-checklist.md)**: Step-by-step setup guide
- **[GitHub Secrets Guide](docs/github-secrets-guide.md)**: Environment variables management
- **[Netlify Migration Guide](docs/netlify-migration-guide.md)**: Migration from GitHub Pages
- **[Deployment Strategy](docs/deployment-strategy.md)**: Complete deployment documentation
- **[Form Handling Guide](docs/form-handling-guide.md)**: Netlify Forms integration

## �📚 Documentation

### For Developers

- **[Contributing Guide](CONTRIBUTING.md)**: Complete setup and development guide
- **[Environment Variables Guide](docs/environment-variables-guide.md)**: Type-safe env var configuration
- **[Deployment Strategy](docs/deployment-strategy.md)**: Multi-platform deployment guide
- **[Testing Strategy](docs/testing-strategy.md)**: When to use unit vs E2E tests
- **[API Documentation](docs/api/)**: Comprehensive utility function docs

### Architecture & Decisions

- **[Architecture Decision Records](docs/adr/)**: Technical decision documentation
- **[Performance Monitoring](docs/performance-monitoring-guide.md)**: Web Vitals and optimization
- **[CI/CD Quality Gates](docs/ci-cd-quality-gates.md)**: Automated quality assurance

### Utility APIs

- **[Logger API](docs/api/logger.md)**: Pino logging with Sentry integration
- **[Accessibility API](docs/api/accessibility.md)**: WCAG helpers and utilities
- **[Web Vitals API](docs/api/web-vitals.md)**: Performance monitoring utilities

## 🤝 Contributing

We welcome contributions! Please see our [Contributing Guide](CONTRIBUTING.md) for:

- **Development Setup**: Environment configuration and tooling
- **Testing Guidelines**: Unit vs E2E testing strategy
- **Code Quality Standards**: TypeScript, accessibility, performance
- **Review Process**: Quality gates and approval workflow

## 📄 License

This project is proprietary and confidential. All rights reserved.

## 🏋️‍♀️ About PretaFit

PretaFit is a leading CrossFit and Brazilian Jiu-Jitsu box in Jacó, Costa Rica, offering:

- **Expert Instruction**: Certified CrossFit and BJJ coaching
- **Community Focus**: Inclusive training environment for all fitness levels
- **Modern Facilities**: State-of-the-art equipment and training space
- **Comprehensive Programs**: CrossFit, BJJ, personal training, and wellness coaching

**Contact Information:**

- **Location**: Jacó, Costa Rica
- **Phone**: +506 7009-2140
- **Instagram**: [@pretafitjaco](https://www.instagram.com/pretafitjaco/)

---

Built with ❤️ by the PretaFit development team using enterprise-grade standards and modern web technologies.
