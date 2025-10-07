import { test, expect } from '@playwright/test';

/**
 * Smoke Tests for Deployment Validation
 *
 * Essential tests to verify deployment readiness
 */

test.describe('Deployment Smoke Tests', () => {
  test('Homepage loads successfully', async ({ page }) => {
    await page.goto('/');

    // Check page loads
    await expect(page).toHaveTitle(/Preta.*Fit/);

    // Check essential content is present
    await expect(page.locator('h1')).toBeVisible();

    // Check navigation works (verify at least one navigation exists)
    const navCount = await page.locator('nav').count();
    expect(navCount).toBeGreaterThan(0); // Check no critical errors in console
    const errors: string[] = [];
    page.on('console', msg => {
      if (msg.type() === 'error') {
        errors.push(msg.text());
      }
    });

    await page.waitForTimeout(2000);
    expect(
      errors.filter(
        error => !error.includes('404') && !error.includes('favicon')
      )
    ).toHaveLength(0);
  });

  test('CrossFit page loads successfully', async ({ page }) => {
    await page.goto('/crossfit');

    await expect(page).toHaveTitle(/CrossFit.*Preta.*Fit/);
    await expect(page.locator('h1')).toBeVisible();

    // Check navigation works (verify at least one navigation exists)
    const navCount = await page.locator('nav').count();
    expect(navCount).toBeGreaterThan(0);
  });

  test('WodWarriors page loads successfully', async ({ page }) => {
    await page.goto('/wodwarriors');

    await expect(page).toHaveTitle(/WOD.*Warriors.*Preta.*Fit/);
    await expect(page.locator('.h1')).toBeVisible(); // Using class selector instead of h1 tag
  });
  test('Sitemap is accessible', async ({ page }) => {
    const response = await page.goto('/sitemap-index.xml');
    expect(response?.status()).toBe(200);

    const content = await page.content();
    expect(content).toContain('sitemap');
    expect(content).toContain('xml');
  });

  test('Robots.txt is accessible', async ({ page }) => {
    const response = await page.goto('/robots.txt');
    expect(response?.status()).toBe(200);

    const content = await page.textContent('body');
    expect(content).toContain('User-agent');
  });

  test('Essential assets load correctly', async ({ page }) => {
    await page.goto('/');

    // Check CSS loads
    const stylesheets = await page.$$('link[rel="stylesheet"]');
    expect(stylesheets.length).toBeGreaterThan(0);

    // Check at least one image loads
    const images = await page.$$('img');
    if (images.length > 0) {
      const firstImage = images[0];
      const src = await firstImage.getAttribute('src');
      if (src) {
        const response = await page.goto(src);
        expect(response?.status()).toBe(200);
        await page.goBack();
      }
    }
  });

  test('Performance baseline check', async ({ page }) => {
    const startTime = Date.now();

    await page.goto('/');
    await page.waitForLoadState('networkidle');

    const loadTime = Date.now() - startTime;

    // Page should load within 5 seconds
    expect(loadTime).toBeLessThan(5000);

    // Check for Web Vitals
    const lcpElement = await page.locator('h1').first();
    await expect(lcpElement).toBeVisible();
  });

  test('Error handling works', async ({ page }) => {
    // Test 404 handling
    const response = await page.goto('/nonexistent-page');

    // Should either redirect to homepage or show 404
    expect([200, 404].includes(response?.status() || 0)).toBeTruthy();
  });

  test('Basic accessibility check', async ({ page }) => {
    await page.goto('/');

    // Check for essential accessibility features
    const title = await page.title();
    expect(title).toBeTruthy();
    expect(title.length).toBeGreaterThan(10);

    // Check for main landmark
    const main = await page.locator('main, [role="main"]').count();
    expect(main).toBeGreaterThan(0);

    // Check for navigation
    const nav = await page.locator('nav, [role="navigation"]').count();
    expect(nav).toBeGreaterThan(0);
  });
});
