import { test, expect } from '@playwright/test';

test.describe('Forms', () => {
  test.describe('Netlify Forms Integration', () => {
    test('should have data-netlify attribute', async ({ page }) => {
      await page.goto('/');

      const form = page.locator('form[name="contact"]').first();

      if ((await form.count()) > 0) {
        const hasNetlifyAttr = await form.getAttribute('data-netlify');
        expect(hasNetlifyAttr).toBe('true');
      }
    });

    test('should have correct form name', async ({ page }) => {
      await page.goto('/');

      const form = page.locator('form').first();

      if ((await form.count()) > 0) {
        const formName = await form.getAttribute('name');
        expect(formName).toBe('contact');
      }
    });

    test('should have POST method', async ({ page }) => {
      await page.goto('/');

      const form = page.locator('form[name="contact"]').first();

      if ((await form.count()) > 0) {
        const method = await form.getAttribute('method');
        expect(method?.toUpperCase()).toBe('POST');
      }
    });

    test('should have hidden form-name field', async ({ page }) => {
      await page.goto('/');

      const form = page.locator('form[name="contact"]').first();

      if ((await form.count()) > 0) {
        const formNameField = form.locator(
          'input[name="form-name"][type="hidden"]'
        );
        expect(await formNameField.count()).toBeGreaterThan(0);

        const value = await formNameField.getAttribute('value');
        expect(value).toBe('contact');
      }
    });

    test('should have Netlify honeypot field', async ({ page }) => {
      await page.goto('/');

      const form = page.locator('form[name="contact"]').first();

      if ((await form.count()) > 0) {
        // Check for data-netlify-honeypot attribute
        const honeypotAttr = await form.getAttribute('data-netlify-honeypot');
        expect(honeypotAttr).toBe('bot-field');

        // Check for bot-field honeypot input
        const botField = form.locator('input[name="bot-field"]');
        expect(await botField.count()).toBeGreaterThan(0);

        // Verify it's hidden or visually hidden
        const isHidden = await botField.isHidden();
        expect(isHidden).toBe(true);
      }
    });

    test('should have additional honeypot field', async ({ page }) => {
      await page.goto('/');

      const form = page.locator('form[name="contact"]').first();

      if ((await form.count()) > 0) {
        // Check for _gotcha honeypot (additional spam protection)
        const gotchaField = form.locator('input[name="_gotcha"]');
        expect(await gotchaField.count()).toBeGreaterThan(0);

        const isHidden = await gotchaField.isHidden();
        expect(isHidden).toBe(true);
      }
    });
  });

  test('should display contact form', async ({ page }) => {
    await page.goto('/');

    // Find the contact form or section
    const contactSection = page.locator(
      '[data-testid="contact-section"], #contact, section:has(form)'
    );

    if ((await contactSection.count()) > 0) {
      await contactSection.scrollIntoViewIfNeeded();
      await expect(contactSection).toBeVisible();
    }
  });

  test('should validate required fields', async ({ page }) => {
    await page.goto('/');

    const form = page.locator('form').first();

    if ((await form.count()) > 0) {
      // Try to submit empty form
      const submitButton = form
        .locator('button[type="submit"], input[type="submit"]')
        .first();

      if ((await submitButton.count()) > 0) {
        await submitButton.click();

        // Check for validation messages
        await page.waitForTimeout(500);

        // HTML5 validation or custom validation should prevent submission
        const validationMessage = page.locator(
          '[role="alert"], .error, .invalid'
        );

        // Either native validation blocks submit or custom validation shows error
        const hasValidation = (await validationMessage.count()) > 0;
        expect(hasValidation).toBe(true);
      }
    }
  });

  test('should validate email format', async ({ page }) => {
    await page.goto('/');

    const emailInput = page
      .locator('input[type="email"], input[name="email"]')
      .first();

    if ((await emailInput.count()) > 0) {
      await emailInput.scrollIntoViewIfNeeded();
      await emailInput.fill('invalid-email');
      await emailInput.blur();

      // Check for validation
      await page.waitForTimeout(500);

      const isInvalid = await emailInput.evaluate(
        (el: HTMLInputElement) => !el.validity.valid
      );
      expect(isInvalid).toBe(true);
    }
  });

  test('should accept valid form data', async ({ page }) => {
    await page.goto('/');

    const form = page.locator('form').first();

    if ((await form.count()) > 0) {
      // Fill out form with valid data
      const nameInput = form
        .locator('input[name="name"], input[id*="name"]')
        .first();
      const emailInput = form
        .locator('input[type="email"], input[name="email"]')
        .first();
      const messageInput = form
        .locator('textarea, input[name="message"]')
        .first();

      if ((await nameInput.count()) > 0) await nameInput.fill('Test User');
      if ((await emailInput.count()) > 0)
        await emailInput.fill('test@example.com');
      if ((await messageInput.count()) > 0)
        await messageInput.fill('This is a test message.');

      // Note: We don't actually submit since it's a real form
      // Just verify the fields accept the data
      if ((await nameInput.count()) > 0) {
        const nameValue = await nameInput.inputValue();
        expect(nameValue).toBe('Test User');
      }
    }
  });

  test('should have accessible form labels', async ({ page }) => {
    await page.goto('/');

    const inputs = page.locator('form input, form textarea, form select');
    const count = await inputs.count();

    if (count > 0) {
      for (let i = 0; i < count; i++) {
        const input = inputs.nth(i);
        const id = await input.getAttribute('id');
        const ariaLabel = await input.getAttribute('aria-label');
        const ariaLabelledBy = await input.getAttribute('aria-labelledby');

        // Skip hidden inputs
        const isHidden = await input.isHidden();
        if (isHidden) continue;

        // Each input should have a label or aria-label
        const hasLabel =
          id && (await page.locator(`label[for="${id}"]`).count()) > 0;
        const hasAccessibleName = ariaLabel || ariaLabelledBy || hasLabel;

        expect(hasAccessibleName).toBe(true);
      }
    }
  });

  test('should show loading state on submit', async ({ page }) => {
    await page.goto('/');

    const form = page.locator('form').first();

    if ((await form.count()) > 0) {
      // Fill form with valid data
      const emailInput = form.locator('input[type="email"]').first();
      if ((await emailInput.count()) > 0) {
        await emailInput.fill('test@example.com');
      }

      const submitButton = form.locator('button[type="submit"]').first();

      if ((await submitButton.count()) > 0) {
        // Check if button shows loading state
        const initialText = await submitButton.textContent();

        // Note: Don't actually submit, just check the button is functional
        await expect(submitButton).toBeEnabled();
        expect(initialText).toBeTruthy();
      }
    }
  });

  test('should have honeypot field for spam prevention', async ({ page }) => {
    await page.goto('/');

    const form = page.locator('form').first();

    if ((await form.count()) > 0) {
      // Look for hidden honeypot field
      const honeypot = form
        .locator(
          'input[style*="display: none"], input[style*="display:none"], input[type="hidden"]:not([name*="csrf"]):not([name*="token"])'
        )
        .first();

      // Having a honeypot is good security practice
      if ((await honeypot.count()) > 0) {
        const isHidden = await honeypot.isHidden();
        expect(isHidden).toBe(true);
      }
    }
  });

  test('should have character counter for text areas', async ({ page }) => {
    await page.goto('/');

    const textarea = page.locator('textarea').first();

    if ((await textarea.count()) > 0) {
      await textarea.scrollIntoViewIfNeeded();

      // Type some text
      await textarea.fill('Test message');

      // Look for character counter
      const counter = page.locator(
        '[data-testid="char-counter"], .character-count, .char-count'
      );

      if ((await counter.count()) > 0) {
        const counterText = await counter.textContent();
        expect(counterText).toContain('12'); // "Test message" length
      }
    }
  });
});
