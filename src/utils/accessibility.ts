/**
 * Accessibility Utilities
 * Helper functions for implementing WCAG 2.1 AA compliant features
 */

import { logger } from './logger';

/**
 * Trap focus within a modal or dialog
 * Ensures keyboard navigation stays within the element
 */
export function trapFocus(element: HTMLElement): () => void {
  const focusableElements = element.querySelectorAll<HTMLElement>(
    'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])'
  );
  const firstElement = focusableElements[0];
  const lastElement = focusableElements[focusableElements.length - 1];

  const handleKeyDown = (e: KeyboardEvent) => {
    if (e.key === 'Tab') {
      if (e.shiftKey && document.activeElement === firstElement) {
        e.preventDefault();
        lastElement.focus();
      } else if (!e.shiftKey && document.activeElement === lastElement) {
        e.preventDefault();
        firstElement.focus();
      }
    }

    // Close on Escape
    if (e.key === 'Escape') {
      const closeButton = element.querySelector<HTMLElement>(
        '[data-close], [aria-label*="Close"], [aria-label*="Cerrar"]'
      );
      if (closeButton) {
        closeButton.click();
      }
    }
  };

  element.addEventListener('keydown', handleKeyDown);

  // Return cleanup function
  return () => {
    element.removeEventListener('keydown', handleKeyDown);
  };
}

/**
 * Announce content changes to screen readers
 * Uses ARIA live regions for dynamic updates
 */
export function announceToScreenReader(
  message: string,
  priority: 'polite' | 'assertive' = 'polite'
): void {
  let liveRegion = document.getElementById('aria-live-region');

  if (!liveRegion) {
    liveRegion = document.createElement('div');
    liveRegion.id = 'aria-live-region';
    liveRegion.setAttribute('aria-live', priority);
    liveRegion.setAttribute('aria-atomic', 'true');
    liveRegion.className = 'sr-only';
    document.body.appendChild(liveRegion);
  }

  // Clear and set new message
  liveRegion.textContent = '';
  setTimeout(() => {
    liveRegion.textContent = message;
  }, 100);
}

/**
 * Check if element is keyboard focusable
 */
export function isFocusable(element: HTMLElement): boolean {
  const focusableTags = [
    'A',
    'BUTTON',
    'INPUT',
    'SELECT',
    'TEXTAREA',
    'DETAILS',
  ];
  const isNaturallyFocusable = focusableTags.includes(element.tagName);
  const hasTabindex =
    element.hasAttribute('tabindex') &&
    element.getAttribute('tabindex') !== '-1';

  return (
    (isNaturallyFocusable || hasTabindex) &&
    !element.hasAttribute('disabled') &&
    !element.hasAttribute('aria-hidden')
  );
}

/**
 * Get all focusable elements within a container
 */
export function getFocusableElements(
  container: HTMLElement | Document = document
): HTMLElement[] {
  const selector =
    'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';
  return Array.from(container.querySelectorAll<HTMLElement>(selector)).filter(
    el => !el.closest('[aria-hidden="true"]')
  );
}

/**
 * Restore focus to previously focused element
 * Useful for modals and dialogs
 */
export function createFocusRestore(): {
  save: () => void;
  restore: () => void;
} {
  let previouslyFocused: HTMLElement | null = null;

  return {
    save: () => {
      previouslyFocused = document.activeElement as HTMLElement;
    },
    restore: () => {
      if (previouslyFocused && typeof previouslyFocused.focus === 'function') {
        previouslyFocused.focus();
      }
    },
  };
}

/**
 * Check color contrast ratio (simplified)
 * For production, use a proper contrast checker library
 */
export function getContrastRatio(
  _foreground: string,
  _background: string
): number {
  // This is a simplified version
  // For production, use a library like 'wcag-contrast'
  // or integrate with design system
  logger.warn(
    'Use a proper contrast checker library for production: wcag-contrast, polished, etc.'
  );
  return 4.5; // Placeholder - implement proper calculation
}

/**
 * Validate form field and return error message
 */
export interface ValidationResult {
  valid: boolean;
  message?: string;
}

export function validateRequired(
  value: string,
  fieldName: string
): ValidationResult {
  if (!value || value.trim() === '') {
    return {
      valid: false,
      message: `${fieldName} es requerido`,
    };
  }
  return { valid: true };
}

export function validateEmail(email: string): ValidationResult {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!emailRegex.test(email)) {
    return {
      valid: false,
      message: 'Por favor ingresa un correo electrónico válido',
    };
  }
  return { valid: true };
}

export function validatePhone(phone: string): ValidationResult {
  const phoneRegex = /^\+?[\d\s-()]+$/;
  if (!phoneRegex.test(phone) || phone.replace(/\D/g, '').length < 8) {
    return {
      valid: false,
      message: 'Por favor ingresa un número de teléfono válido',
    };
  }
  return { valid: true };
}
