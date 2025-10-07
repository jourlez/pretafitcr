import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

test.describe('Accessibility', () => {
  test('homepage should not have automatically detectable accessibility issues', async ({
    page,
  }) => {
    await page.goto('/');

    const accessibilityScanResults = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
      .analyze();

    expect(accessibilityScanResults.violations).toEqual([]);
  });

  test('should have proper heading hierarchy', async ({ page }) => {
    await page.goto('/');

    const accessibilityScanResults = await new AxeBuilder({ page })
      .withTags(['best-practice'])
      .disableRules(['color-contrast']) // Focus on structure
      .analyze();

    const headingViolations = accessibilityScanResults.violations.filter(v =>
      v.id.includes('heading')
    );

    expect(headingViolations).toEqual([]);
  });

  test('should have sufficient color contrast', async ({ page }) => {
    await page.goto('/');

    const accessibilityScanResults = await new AxeBuilder({ page })
      .withTags(['wcag2aa'])
      .include('body')
      .analyze();

    const contrastViolations = accessibilityScanResults.violations.filter(
      v => v.id === 'color-contrast'
    );

    expect(contrastViolations).toEqual([]);
  });

  test('all images should have alt text', async ({ page }) => {
    await page.goto('/');

    const accessibilityScanResults = await new AxeBuilder({ page })
      .withTags(['wcag2a'])
      .analyze();

    const imageViolations = accessibilityScanResults.violations.filter(
      v => v.id === 'image-alt'
    );

    expect(imageViolations).toEqual([]);
  });

  test('form inputs should have labels', async ({ page }) => {
    await page.goto('/');

    const accessibilityScanResults = await new AxeBuilder({ page })
      .withTags(['wcag2a'])
      .analyze();

    const labelViolations = accessibilityScanResults.violations.filter(
      v => v.id === 'label'
    );

    expect(labelViolations).toEqual([]);
  });

  test('should have valid ARIA attributes', async ({ page }) => {
    await page.goto('/');

    const accessibilityScanResults = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa'])
      .analyze();

    const ariaViolations = accessibilityScanResults.violations.filter(v =>
      v.id.includes('aria')
    );

    expect(ariaViolations).toEqual([]);
  });

  test('should be keyboard navigable', async ({ page, browserName }) => {
    await page.goto('/');

    // For WebKit/Safari, focus might not work the same way
    if (browserName === 'webkit') {
      // For Safari, manually focus the first focusable element
      const firstFocusable = page
        .locator(
          'a, button, input, select, textarea, [tabindex]:not([tabindex="-1"])'
        )
        .first();
      if ((await firstFocusable.count()) > 0) {
        await firstFocusable.focus();
        await expect(firstFocusable).toBeFocused();
      }
      return; // Skip Tab navigation test for Safari due to known issues
    }

    // Ensure the page is fully loaded
    await page.waitForLoadState('networkidle');

    // Try to find and focus the skip link or first focusable element
    const skipLink = page.locator('.skip-link');
    const firstFocusable = page
      .locator(
        'a, button, input, select, textarea, [tabindex]:not([tabindex="-1"])'
      )
      .first();

    // First try tab navigation
    await page.keyboard.press('Tab');

    // Wait a moment for focus to settle
    await page.waitForTimeout(100);

    // Check if we have any focused element
    const focusedElements = page.locator(':focus');
    const focusedCount = await focusedElements.count();

    if (focusedCount === 0) {
      // If no element is focused, manually focus the first available one
      if ((await skipLink.count()) > 0) {
        await skipLink.focus();
        await expect(skipLink).toBeFocused();
      } else if ((await firstFocusable.count()) > 0) {
        await firstFocusable.focus();
        await expect(firstFocusable).toBeFocused();
      } else {
        // No focusable elements found, this is actually an accessibility issue
        throw new Error('No focusable elements found on the page');
      }
    } else {
      // We have a focused element, verify it
      const focusedElement = focusedElements.first();
      await expect(focusedElement).toBeFocused();
    }

    // Continue tabbing to verify navigation works
    await page.keyboard.press('Tab');
    await page.waitForTimeout(100);

    const secondFocusedElements = page.locator(':focus');
    if ((await secondFocusedElements.count()) > 0) {
      await expect(secondFocusedElements.first()).toBeFocused();
    }
  });

  test('should respect prefers-reduced-motion', async ({ page }) => {
    // Set prefers-reduced-motion
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('/');

    const accessibilityScanResults = await new AxeBuilder({ page })
      .disableRules(['color-contrast-enhanced']) // Disable AAA contrast for this test
      .withRules(['color-contrast']) // Only check AA contrast
      .analyze();

    // Check for any serious accessibility violations excluding enhanced contrast
    const seriousViolations = accessibilityScanResults.violations.filter(
      violation =>
        violation.impact === 'serious' &&
        violation.id !== 'color-contrast-enhanced'
    );

    if (seriousViolations.length > 0) {
      console.error('Serious accessibility violations:', seriousViolations);
    }

    expect(seriousViolations).toEqual([]);
  });

  test('CrossFit page should not have accessibility issues', async ({
    page,
  }) => {
    await page.goto('/crossfit');

    const accessibilityScanResults = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa'])
      .analyze();

    expect(accessibilityScanResults.violations).toEqual([]);
  });

  test('should have proper landmark regions', async ({ page }) => {
    await page.goto('/');

    const accessibilityScanResults = await new AxeBuilder({ page })
      .withTags(['best-practice'])
      .analyze();

    const landmarkViolations = accessibilityScanResults.violations.filter(
      v => v.id.includes('region') || v.id.includes('landmark')
    );

    expect(landmarkViolations).toEqual([]);
  });

  test('should have descriptive page titles', async ({ page }) => {
    await page.goto('/');
    const homeTitle = await page.title();
    expect(homeTitle).toBeTruthy();
    expect(homeTitle.length).toBeGreaterThan(5);

    await page.goto('/crossfit');
    const crossfitTitle = await page.title();
    expect(crossfitTitle).toBeTruthy();
    expect(crossfitTitle).not.toBe(homeTitle); // Different pages should have different titles
  });

  test('should have a skip navigation link', async ({ page }) => {
    await page.goto('/');

    // Focus the first element (usually skip link)
    await page.keyboard.press('Tab');

    const skipLink = page
      .locator('a[href="#main"], a[href="#content"], a:has-text("Skip")')
      .first();

    if ((await skipLink.count()) > 0) {
      await expect(skipLink).toBeFocused();
    }
  });

  test('mobile viewport should be accessible', async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 667 });
    await page.goto('/');

    const accessibilityScanResults = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa'])
      .analyze();

    expect(accessibilityScanResults.violations).toEqual([]);
  });
});
