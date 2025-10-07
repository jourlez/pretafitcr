import { test } from '@playwright/test';

test.describe('Mobile Navigation - Safari Debug', () => {
  test('debug mobile menu toggle in Safari', async ({ page }) => {
    // Configure mobile Safari
    await page.setViewportSize({ width: 375, height: 667 });

    // Enable console logging
    page.on('console', (msg: unknown) =>
      console.log('BROWSER LOG:', (msg as any).text())
    );
    page.on('pageerror', (err: unknown) =>
      console.log('BROWSER ERROR:', (err as any).message)
    );

    await page.goto('http://localhost:4321/');

    // Wait for page to load completely
    await page.waitForLoadState('networkidle');

    // Check if mobile button exists and is visible
    const mobileButton = page.locator('.mnav-btn');
    console.log('Mobile button count:', await mobileButton.count());
    console.log('Mobile button visible:', await mobileButton.isVisible());

    if ((await mobileButton.count()) > 0) {
      // Get initial aria-expanded
      const initialExpanded = await mobileButton.getAttribute('aria-expanded');
      console.log('Initial aria-expanded:', initialExpanded);

      // Get initial classes
      const initialClasses = await mobileButton.getAttribute('class');
      console.log('Initial classes:', initialClasses);

      // Try clicking with force
      await mobileButton.click({ force: true });

      // Wait a bit for JavaScript to execute
      await page.waitForTimeout(500);

      // Check new state
      const newExpanded = await mobileButton.getAttribute('aria-expanded');
      console.log('New aria-expanded:', newExpanded);

      // Check new classes
      const newClasses = await mobileButton.getAttribute('class');
      console.log('New classes:', newClasses);

      // Check if mobile overlay is visible
      const overlay = page.locator('.mobile-nav-overlay');
      console.log('Overlay visible:', await overlay.isVisible());

      // Check overlay classes
      const overlayClasses = await overlay.getAttribute('class');
      console.log('Overlay classes:', overlayClasses);

      // Get all console logs that happened
      await page.evaluate(() => {
        console.log('JavaScript execution test - this should appear in logs');
      });
    }
  });
});
