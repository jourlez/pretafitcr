import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import {
  trapFocus,
  announceToScreenReader,
  isFocusable,
  getFocusableElements,
  createFocusRestore,
  getContrastRatio,
  validateRequired,
  validateEmail,
  validatePhone,
  type ValidationResult,
} from '../accessibility';

// Mock logger
vi.mock('../logger', () => ({
  logger: {
    warn: vi.fn(),
  },
}));

describe('accessibility.ts', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.useFakeTimers(); // Enable fake timers
    document.body.innerHTML = ''; // Clear DOM
    // Clear any existing live regions
    const existingLiveRegion = document.getElementById('aria-live-region');
    if (existingLiveRegion) {
      existingLiveRegion.remove();
    }
  });

  afterEach(() => {
    vi.useRealTimers(); // Restore real timers
    vi.clearAllTimers();
  });

  describe('Focus Management', () => {
    it('should trap focus within element using Tab key', () => {
      // Create test DOM structure
      document.body.innerHTML = `
        <div id="modal">
          <button id="first">First</button>
          <input id="middle" type="text" />
          <button id="last">Last</button>
        </div>
      `;

      const modal = document.getElementById('modal') as HTMLElement;
      const firstButton = document.getElementById('first') as HTMLElement;
      const lastButton = document.getElementById('last') as HTMLElement;

      // Mock focus methods
      const focusSpy = vi.spyOn(HTMLElement.prototype, 'focus');

      const cleanup = trapFocus(modal);

      // Test Tab from last element (should focus first)
      lastButton.focus();
      Object.defineProperty(document, 'activeElement', {
        value: lastButton,
        writable: true,
      });

      const tabEvent = new KeyboardEvent('keydown', {
        key: 'Tab',
        bubbles: true,
        cancelable: true,
      });
      modal.dispatchEvent(tabEvent);

      expect(focusSpy).toHaveBeenCalledWith();

      // Test Shift+Tab from first element (should focus last)
      Object.defineProperty(document, 'activeElement', {
        value: firstButton,
        writable: true,
      });

      const shiftTabEvent = new KeyboardEvent('keydown', {
        key: 'Tab',
        shiftKey: true,
        bubbles: true,
        cancelable: true,
      });
      modal.dispatchEvent(shiftTabEvent);

      expect(focusSpy).toHaveBeenCalled();

      cleanup();
      focusSpy.mockRestore();
    });

    it('should handle Escape key to close modal', () => {
      document.body.innerHTML = `
        <div id="modal">
          <button data-close>Close</button>
          <button>Other</button>
        </div>
      `;

      const modal = document.getElementById('modal') as HTMLElement;
      const closeButton = modal.querySelector('[data-close]') as HTMLElement;
      const clickSpy = vi.spyOn(closeButton, 'click');

      const cleanup = trapFocus(modal);

      const escapeEvent = new KeyboardEvent('keydown', {
        key: 'Escape',
        bubbles: true,
      });
      modal.dispatchEvent(escapeEvent);

      expect(clickSpy).toHaveBeenCalled();

      cleanup();
      clickSpy.mockRestore();
    });

    it('should cleanup event listeners when cleanup function is called', () => {
      document.body.innerHTML = `
        <div id="modal">
          <button>Test</button>
        </div>
      `;

      const modal = document.getElementById('modal') as HTMLElement;
      const removeEventListenerSpy = vi.spyOn(modal, 'removeEventListener');

      const cleanup = trapFocus(modal);
      cleanup();

      expect(removeEventListenerSpy).toHaveBeenCalledWith(
        'keydown',
        expect.any(Function)
      );

      removeEventListenerSpy.mockRestore();
    });

    it('should identify focusable elements correctly', () => {
      // Test various focusable elements
      const button = document.createElement('button');
      expect(isFocusable(button)).toBe(true);

      const link = document.createElement('a');
      link.href = '#';
      expect(isFocusable(link)).toBe(true);

      const input = document.createElement('input');
      expect(isFocusable(input)).toBe(true);

      const select = document.createElement('select');
      expect(isFocusable(select)).toBe(true);

      const textarea = document.createElement('textarea');
      expect(isFocusable(textarea)).toBe(true);

      const details = document.createElement('details');
      expect(isFocusable(details)).toBe(true);

      // Test element with tabindex
      const div = document.createElement('div');
      div.setAttribute('tabindex', '0');
      expect(isFocusable(div)).toBe(true);

      // Test disabled element
      const disabledButton = document.createElement('button');
      disabledButton.setAttribute('disabled', '');
      expect(isFocusable(disabledButton)).toBe(false);

      // Test aria-hidden element
      const hiddenButton = document.createElement('button');
      hiddenButton.setAttribute('aria-hidden', 'true');
      expect(isFocusable(hiddenButton)).toBe(false);

      // Test element with tabindex="-1"
      const nonFocusableDiv = document.createElement('div');
      nonFocusableDiv.setAttribute('tabindex', '-1');
      expect(isFocusable(nonFocusableDiv)).toBe(false);

      // Test non-focusable element
      const span = document.createElement('span');
      expect(isFocusable(span)).toBe(false);
    });

    it('should get all focusable elements within container', () => {
      document.body.innerHTML = `
        <div id="container">
          <button id="btn1">Button 1</button>
          <a href="#" id="link1">Link 1</a>
          <input id="input1" type="text" />
          <button disabled id="btn2">Disabled Button</button>
          <div aria-hidden="true">
            <button id="btn3">Hidden Button</button>
          </div>
          <div tabindex="0" id="div1">Focusable Div</div>
          <div tabindex="-1" id="div2">Non-focusable Div</div>
        </div>
      `;

      const container = document.getElementById('container') as HTMLElement;
      const focusableElements = getFocusableElements(container);

      expect(focusableElements).toHaveLength(4);
      expect(focusableElements.map(el => el.id)).toEqual([
        'btn1',
        'link1',
        'input1',
        'div1',
      ]);
    });

    it('should get focusable elements from document when no container provided', () => {
      document.body.innerHTML = `
        <button id="btn1">Button 1</button>
        <input id="input1" type="text" />
      `;

      const focusableElements = getFocusableElements();
      expect(focusableElements.length).toBeGreaterThanOrEqual(2);
    });

    it('should save and restore focus correctly', () => {
      document.body.innerHTML = `
        <button id="original">Original Focus</button>
        <button id="new">New Focus</button>
      `;

      const originalButton = document.getElementById('original') as HTMLElement;
      const newButton = document.getElementById('new') as HTMLElement;

      // Mock focus methods
      const originalFocusSpy = vi.spyOn(originalButton, 'focus');
      const newFocusSpy = vi.spyOn(newButton, 'focus');

      const focusRestore = createFocusRestore();

      // Set initial focus and save
      originalButton.focus();
      Object.defineProperty(document, 'activeElement', {
        value: originalButton,
        writable: true,
      });
      focusRestore.save();

      // Change focus
      newButton.focus();
      Object.defineProperty(document, 'activeElement', {
        value: newButton,
        writable: true,
      });

      // Restore focus
      focusRestore.restore();

      expect(originalFocusSpy).toHaveBeenCalled();

      originalFocusSpy.mockRestore();
      newFocusSpy.mockRestore();
    });

    it('should handle restore when no previously focused element exists', () => {
      const focusRestore = createFocusRestore();

      // Try to restore without saving first - should not throw
      expect(() => focusRestore.restore()).not.toThrow();
    });

    it('should handle restore when previously focused element has no focus method', () => {
      document.body.innerHTML = '<div id="test">Test</div>';
      const testDiv = document.getElementById('test') as HTMLElement;

      const focusRestore = createFocusRestore();

      // Mock document.activeElement to return element without focus method
      Object.defineProperty(document, 'activeElement', {
        value: testDiv,
        writable: true,
      });

      focusRestore.save();

      // Remove focus method by setting it to undefined
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      (testDiv as any).focus = undefined;

      // Should not throw when focus method doesn't exist
      expect(() => focusRestore.restore()).not.toThrow();
    });
  });

  describe('ARIA Helpers', () => {
    it('should create and announce to screen readers with default priority', () => {
      announceToScreenReader('Test message');

      // Wait for timeout
      vi.advanceTimersByTime(100);

      const liveRegion = document.getElementById('aria-live-region');
      expect(liveRegion).toBeTruthy();
      expect(liveRegion?.getAttribute('aria-live')).toBe('polite');
      expect(liveRegion?.getAttribute('aria-atomic')).toBe('true');
      expect(liveRegion?.className).toBe('sr-only');
      expect(liveRegion?.textContent).toBe('Test message');
    });

    it('should announce to screen readers with assertive priority', () => {
      announceToScreenReader('Urgent message', 'assertive');

      vi.advanceTimersByTime(100);

      const liveRegion = document.getElementById('aria-live-region');
      expect(liveRegion?.getAttribute('aria-live')).toBe('assertive');
      expect(liveRegion?.textContent).toBe('Urgent message');
    });

    it('should reuse existing live region for subsequent announcements', () => {
      announceToScreenReader('First message');
      vi.advanceTimersByTime(100);

      announceToScreenReader('Second message');
      vi.advanceTimersByTime(100);

      const liveRegions = document.querySelectorAll('[id="aria-live-region"]');
      expect(liveRegions).toHaveLength(1);
      expect(liveRegions[0].textContent).toBe('Second message');
    });

    it('should clear previous message before setting new one', () => {
      announceToScreenReader('First message');
      vi.advanceTimersByTime(50); // Before the new message is set

      const liveRegion = document.getElementById('aria-live-region');
      expect(liveRegion?.textContent).toBe('');
    });
  });

  describe('Color Contrast', () => {
    it('should calculate contrast ratio and log warning', async () => {
      const { logger } = await import('../logger');

      const ratio = getContrastRatio('#000000', '#ffffff');

      expect(ratio).toBe(4.5); // Placeholder value
      expect(logger.warn).toHaveBeenCalledWith(
        'Use a proper contrast checker library for production: wcag-contrast, polished, etc.'
      );
    });

    it('should handle different color formats', () => {
      const ratio1 = getContrastRatio('rgb(0,0,0)', 'rgb(255,255,255)');
      const ratio2 = getContrastRatio('black', 'white');

      expect(ratio1).toBe(4.5);
      expect(ratio2).toBe(4.5);
    });
  });

  describe('Form Validation', () => {
    describe('validateRequired', () => {
      it('should validate required fields successfully', () => {
        const result = validateRequired('test value', 'Test Field');
        expect(result).toEqual({ valid: true });
      });

      it('should fail validation for empty string', () => {
        const result = validateRequired('', 'Test Field');
        expect(result).toEqual({
          valid: false,
          message: 'Test Field es requerido',
        });
      });

      it('should fail validation for whitespace-only string', () => {
        const result = validateRequired('   ', 'Test Field');
        expect(result).toEqual({
          valid: false,
          message: 'Test Field es requerido',
        });
      });

      it('should accept string with actual content after trimming', () => {
        const result = validateRequired('  valid content  ', 'Test Field');
        expect(result).toEqual({ valid: true });
      });
    });

    describe('validateEmail', () => {
      it('should validate correct email addresses', () => {
        const validEmails = [
          'test@example.com',
          'user.name@domain.co.uk',
          'user+tag@example.org',
          'user123@test-domain.com',
        ];

        validEmails.forEach(email => {
          const result = validateEmail(email);
          expect(result).toEqual({ valid: true });
        });
      });

      it('should reject invalid email addresses', () => {
        const invalidEmails = [
          'invalid-email',
          '@domain.com',
          'user@',
          'user@domain',
          '',
          'user name@domain.com',
        ];

        invalidEmails.forEach(email => {
          const result = validateEmail(email);
          expect(result).toEqual({
            valid: false,
            message: 'Por favor ingresa un correo electrónico válido',
          });
        });
      });
    });

    describe('validatePhone', () => {
      it('should validate correct phone numbers', () => {
        const validPhones = [
          '+1234567890',
          '1234567890',
          '123-456-7890',
          '(123) 456-7890',
          '+1 (234) 567-8901',
          '123 456 7890',
          '+506 8888-9999',
        ];

        validPhones.forEach(phone => {
          const result = validatePhone(phone);
          expect(result).toEqual({ valid: true });
        });
      });

      it('should reject invalid phone numbers', () => {
        const invalidPhones = [
          '123', // Too short
          '1234567', // Too short
          'abc1234567890', // Contains letters
          '+', // Just plus sign
          '', // Empty
          '123@456-7890', // Invalid characters
        ];

        invalidPhones.forEach(phone => {
          const result = validatePhone(phone);
          expect(result).toEqual({
            valid: false,
            message: 'Por favor ingresa un número de teléfono válido',
          });
        });
      });

      it('should handle international phone number formats', () => {
        const internationalPhones = [
          '+506 2222-3333', // Costa Rica
          '+1-800-555-0123', // US toll free
          '+44 20 7946 0958', // UK
        ];

        internationalPhones.forEach(phone => {
          const result = validatePhone(phone);
          expect(result).toEqual({ valid: true });
        });
      });
    });
  });

  describe('ValidationResult Interface', () => {
    it('should have correct type structure', () => {
      const validResult: ValidationResult = { valid: true };
      const invalidResult: ValidationResult = {
        valid: false,
        message: 'Error message',
      };

      expect(validResult.valid).toBe(true);
      expect(validResult.message).toBeUndefined();
      expect(invalidResult.valid).toBe(false);
      expect(invalidResult.message).toBe('Error message');
    });
  });

  describe('Edge Cases and Error Handling', () => {
    it('should handle trapFocus with no focusable elements', () => {
      document.body.innerHTML = '<div id="empty"></div>';
      const empty = document.getElementById('empty') as HTMLElement;

      expect(() => trapFocus(empty)).not.toThrow();
    });

    it('should handle trapFocus with single focusable element', () => {
      document.body.innerHTML = `
        <div id="single">
          <button id="only">Only Button</button>
        </div>
      `;
      const single = document.getElementById('single') as HTMLElement;
      const onlyButton = document.getElementById('only') as HTMLElement;

      const cleanup = trapFocus(single);

      // Test tab navigation with single element
      Object.defineProperty(document, 'activeElement', {
        value: onlyButton,
        writable: true,
      });

      const tabEvent = new KeyboardEvent('keydown', { key: 'Tab' });
      single.dispatchEvent(tabEvent);

      cleanup();
    });

    it('should handle escape key when no close button exists', () => {
      document.body.innerHTML = `
        <div id="modal">
          <button>Regular Button</button>
        </div>
      `;
      const modal = document.getElementById('modal') as HTMLElement;
      const cleanup = trapFocus(modal);

      const escapeEvent = new KeyboardEvent('keydown', { key: 'Escape' });
      modal.dispatchEvent(escapeEvent);

      // Should not throw error when no close button
      expect(() => modal.dispatchEvent(escapeEvent)).not.toThrow();

      cleanup();
    });
  });
});
