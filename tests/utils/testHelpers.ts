/**
 * Test Helpers for Improved Test Reliability
 *
 * Provides utility functions for more stable and robust E2E tests
 */

import { Page, expect } from '@playwright/test';

/**
 * Wait for navigation to complete with retry logic
 */
export async function waitForNavigationWithRetry(
  page: Page,
  action: () => Promise<void>,
  expectedUrl?: string,
  retries = 3
): Promise<void> {
  for (let i = 0; i < retries; i++) {
    try {
      await Promise.all([
        page.waitForLoadState('networkidle', { timeout: 10000 }),
        action(),
      ]);

      if (expectedUrl) {
        expect(page.url()).toContain(expectedUrl);
      }
      return;
    } catch (error) {
      console.log(`Navigation attempt ${i + 1} failed:`, error);
      if (i === retries - 1) throw error;
      await page.waitForTimeout(1000);
    }
  }
}

/**
 * Wait for mobile menu to be in expected state
 */
export async function waitForMobileMenuState(
  page: Page,
  isOpen: boolean,
  timeout = 5000
): Promise<void> {
  const mobileToggle = page.locator('[data-testid="mobile-menu-toggle"]');

  await expect(mobileToggle).toBeVisible({ timeout });

  await page.waitForFunction(
    ([expected]) => {
      const button = document.querySelector(
        '[data-testid="mobile-menu-toggle"]'
      ) as HTMLElement;
      return button?.getAttribute('aria-expanded') === expected.toString();
    },
    [isOpen],
    { timeout }
  );
}

/**
 * Find first focusable element with retry logic
 */
export async function findFirstFocusableElement(
  page: Page,
  _timeout = 5000
): Promise<void> {
  // List of focusable selectors in order of priority
  const focusableSelectors = [
    '.skip-link',
    'a[href]',
    'button:not([disabled])',
    'input:not([disabled])',
    'select:not([disabled])',
    'textarea:not([disabled])',
    '[tabindex]:not([tabindex="-1"])',
  ];

  for (const selector of focusableSelectors) {
    try {
      const element = page.locator(selector).first();
      if (await element.isVisible({ timeout: 1000 })) {
        await element.focus();
        await expect(element).toBeFocused({ timeout: 2000 });
        return;
      }
    } catch (error) {
      // Continue to next selector
      console.log(`Failed to focus ${selector}:`, error);
    }
  }

  throw new Error('No focusable element found');
}

/**
 * Click element with enhanced reliability
 */
export async function clickWithRetry(
  page: Page,
  selector: string,
  retries = 3
): Promise<void> {
  for (let i = 0; i < retries; i++) {
    try {
      const element = page.locator(selector);
      await element.waitFor({ state: 'visible', timeout: 5000 });
      await element.click({ timeout: 5000 });
      return;
    } catch (error) {
      console.log(`Click attempt ${i + 1} failed:`, error);
      if (i === retries - 1) throw error;
      await page.waitForTimeout(500);
    }
  }
}

/**
 * Enhanced browser back navigation with state verification
 */
export async function goBackWithVerification(
  page: Page,
  expectedUrl: string,
  timeout = 10000
): Promise<void> {
  // Perform back navigation
  await page.goBack();

  // Wait for the navigation to complete
  await page.waitForLoadState('networkidle', { timeout });

  // Verify we're at the expected URL
  await page.waitForFunction(
    ([expected]) => {
      return window.location.href === expected;
    },
    [expectedUrl],
    { timeout }
  );

  const finalUrl = page.url();
  if (finalUrl !== expectedUrl && !finalUrl.includes('about:blank')) {
    throw new Error(`Expected ${expectedUrl}, got ${finalUrl}`);
  }
} /**
 * Check color contrast with better error reporting
 */
export async function checkAccessibilityWithDetails(page: Page) {
  const AxeBuilder = (await import('@axe-core/playwright')).default;

  const accessibilityScanResults = await new AxeBuilder({ page })
    .withRules(['color-contrast', 'color-contrast-enhanced'])
    .analyze();

  if (accessibilityScanResults.violations.length > 0) {
    console.error(
      'Accessibility violations found:',
      accessibilityScanResults.violations
    );
    throw new Error(
      `Found ${accessibilityScanResults.violations.length} accessibility violations`
    );
  }

  return accessibilityScanResults;
}
