import { test, expect } from '@playwright/test';

test.describe('Homepage', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/');
  });

  test('should load successfully', async ({ page }) => {
    await expect(page).toHaveTitle(/Preta Fit Jacó.*CrossFit.*BJJ.*Wellness/i);
  });

  test('should display hero section', async ({ page }) => {
    const hero = page.locator(
      '[data-testid="hero-section"], section:first-child'
    );
    await expect(hero).toBeVisible();
  });

  test('should have working navigation', async ({ page }) => {
    // Check for desktop navigation first
    const desktopNav = page.locator('nav.links');
    const mobileNav = page.locator('nav.mobile-nav-panel');

    // On mobile viewports, mobile nav should exist
    const viewportSize = page.viewportSize();
    if (viewportSize && viewportSize.width < 768) {
      await expect(mobileNav).toHaveCount(1);
      // Check mobile menu toggle exists
      const toggle = page.locator('[data-testid="mobile-menu-toggle"]');
      await expect(toggle).toBeVisible();
    } else {
      // On desktop, desktop nav should be visible
      await expect(desktopNav).toBeVisible();
      // Check for navigation links
      const links = desktopNav.locator('a');
      await expect(links).not.toHaveCount(0);
    }
  });

  test('should display main content sections', async ({ page }) => {
    // Check for multiple sections
    const sections = page.locator('section');
    const count = await sections.count();
    expect(count).toBeGreaterThan(2); // At least Hero, content, and footer sections
  });

  test('should have accessible images with alt text', async ({ page }) => {
    const images = page.locator('img');
    const count = await images.count();

    if (count > 0) {
      for (let i = 0; i < count; i++) {
        const img = images.nth(i);
        const alt = await img.getAttribute('alt');
        expect(alt).not.toBeNull();
      }
    }
  });

  test('should be responsive on mobile viewport', async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 667 });
    const body = page.locator('body');
    await expect(body).toBeVisible();

    // Check mobile navigation
    const mobileMenu = page.locator(
      '[data-testid="mobile-menu"], .mnav-btn, button[aria-label*="menu" i]'
    );
    if ((await mobileMenu.count()) > 0) {
      await expect(mobileMenu.first()).toBeVisible();
    }
  });

  test('should have footer', async ({ page }) => {
    const footer = page.locator('footer');
    await expect(footer).toBeVisible();
  });

  test('should load without JavaScript errors', async ({ page }) => {
    const errors: string[] = [];
    const failedRequests: string[] = [];

    page.on('console', msg => {
      if (msg.type() === 'error') {
        errors.push(msg.text());
      }
    });

    // Track failed network requests
    page.on('requestfailed', request => {
      failedRequests.push(`${request.url()} - ${request.failure()?.errorText}`);
    });

    await page.goto('/');
    await page.waitForLoadState('networkidle');

    // Log failed requests for debugging
    if (failedRequests.length > 0) {
      console.log('Failed network requests:', failedRequests);
    }

    // Allow for some expected errors in development and external resources
    const criticalErrors = errors.filter(
      error =>
        !error.includes('favicon') &&
        !error.includes('DevTools') &&
        !error.includes('maps.googleapis.com') &&
        !error.includes('maps-api-v3') &&
        // Generic 404 errors are often from external resources like Google Maps iframes
        !error.includes(
          'Failed to load resource: the server responded with a status of 404'
        )
    );

    // Log all errors for debugging
    if (criticalErrors.length > 0) {
      console.log('JavaScript errors found:', criticalErrors);
    }

    expect(criticalErrors.length).toBe(0);
  });
});
