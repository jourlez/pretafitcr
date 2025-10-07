import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import {
  contactFormSchema,
  newsletterSchema,
  validateContactForm,
  validateNewsletterForm,
  sanitizeInput,
  checkHoneypot,
  getUserIdentifier,
  submitToFormSpree,
  formRateLimiter,
} from '../formHandling';

// Mock fetch for FormSpree tests
global.fetch = vi.fn();

// Mock logger
vi.mock('../logger', () => ({
  logger: {
    error: vi.fn(),
  },
}));

// Mock localStorage for getUserIdentifier tests
const localStorageMock = {
  getItem: vi.fn(),
  setItem: vi.fn(),
  removeItem: vi.fn(),
  clear: vi.fn(),
};
Object.defineProperty(global, 'localStorage', {
  value: localStorageMock,
  writable: true,
});

describe('formHandling.ts', () => {
  describe('contactFormSchema', () => {
    it('should validate correct contact form data', () => {
      const data = {
        name: 'John Doe',
        email: 'john@example.com',
        phone: '+506 1234-5678',
        message: 'This is a test message with more than 10 characters.',
      };

      const result = contactFormSchema.safeParse(data);
      expect(result.success).toBe(true);
    });

    it('should reject name that is too short', () => {
      const data = {
        name: 'A',
        email: 'john@example.com',
        message: 'Valid message here.',
      };

      const result = contactFormSchema.safeParse(data);
      expect(result.success).toBe(false);
    });

    it('should reject invalid email', () => {
      const data = {
        name: 'John Doe',
        email: 'invalid-email',
        message: 'Valid message here.',
      };

      const result = contactFormSchema.safeParse(data);
      expect(result.success).toBe(false);
    });

    it('should normalize email to lowercase', () => {
      const data = {
        name: 'John Doe',
        email: 'JOHN@EXAMPLE.COM',
        message: 'Valid message here.',
      };

      const result = contactFormSchema.safeParse(data);
      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data.email).toBe('john@example.com');
      }
    });

    it('should accept optional phone number', () => {
      const data = {
        name: 'John Doe',
        email: 'john@example.com',
        phone: '',
        message: 'Valid message here.',
      };

      const result = contactFormSchema.safeParse(data);
      expect(result.success).toBe(true);
    });

    it('should reject message that is too short', () => {
      const data = {
        name: 'John Doe',
        email: 'john@example.com',
        message: 'Short',
      };

      const result = contactFormSchema.safeParse(data);
      expect(result.success).toBe(false);
    });

    it('should reject message that is too long', () => {
      const data = {
        name: 'John Doe',
        email: 'john@example.com',
        message: 'A'.repeat(1001), // 1001 characters
      };

      const result = contactFormSchema.safeParse(data);
      expect(result.success).toBe(false);
    });
  });

  describe('newsletterSchema', () => {
    it('should validate correct newsletter data', () => {
      const data = {
        email: 'john@example.com',
        consent: true,
      };

      const result = newsletterSchema.safeParse(data);
      expect(result.success).toBe(true);
    });

    it('should reject invalid email', () => {
      const data = {
        email: 'invalid-email',
        consent: true,
      };

      const result = newsletterSchema.safeParse(data);
      expect(result.success).toBe(false);
    });

    it('should reject when consent is false', () => {
      const data = {
        email: 'john@example.com',
        consent: false,
      };

      const result = newsletterSchema.safeParse(data);
      expect(result.success).toBe(false);
    });

    it('should normalize email to lowercase', () => {
      const data = {
        email: 'JOHN@EXAMPLE.COM',
        consent: true,
      };

      const result = newsletterSchema.safeParse(data);
      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data.email).toBe('john@example.com');
      }
    });
  });

  describe('validateContactForm', () => {
    it('should return success with valid data', () => {
      const data = {
        name: 'John Doe',
        email: 'john@example.com',
        message: 'This is a valid message.',
      };

      const result = validateContactForm(data);
      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data.name).toBe('John Doe');
      }
    });

    it('should return errors with invalid data', () => {
      const data = {
        name: 'A',
        email: 'invalid',
        message: 'Short',
      };

      const result = validateContactForm(data);
      expect(result.success).toBe(false);
      if (!result.success) {
        expect(result.errors).toHaveProperty('name');
        expect(result.errors).toHaveProperty('email');
        expect(result.errors).toHaveProperty('message');
      }
    });
  });

  describe('validateNewsletterForm', () => {
    it('should return success with valid data', () => {
      const data = {
        email: 'john@example.com',
        consent: true,
      };

      const result = validateNewsletterForm(data);
      expect(result.success).toBe(true);
    });

    it('should return errors with invalid data', () => {
      const data = {
        email: 'invalid',
        consent: false,
      };

      const result = validateNewsletterForm(data);
      expect(result.success).toBe(false);
      if (!result.success) {
        expect(result.errors).toBeDefined();
      }
    });
  });

  describe('checkHoneypot', () => {
    it('should return true when honeypot is empty', () => {
      expect(checkHoneypot('')).toBe(true);
    });

    it('should return false when honeypot has value', () => {
      expect(checkHoneypot('bot-filled-this')).toBe(false);
    });

    it('should return false for whitespace', () => {
      expect(checkHoneypot('   ')).toBe(false);
    });
  });

  describe('getUserIdentifier', () => {
    beforeEach(() => {
      // Clear localStorage mocks for these tests
      localStorageMock.getItem.mockClear();
      localStorageMock.setItem.mockClear();
      localStorageMock.removeItem.mockClear();
    });

    it('should return a string identifier', () => {
      localStorageMock.getItem.mockReturnValue(null);

      const identifier = getUserIdentifier();
      expect(typeof identifier).toBe('string');
      expect(identifier.length).toBeGreaterThan(0);
    });

    it('should return consistent identifier for same session', () => {
      const existingId = 'consistent-test-id';
      localStorageMock.getItem.mockReturnValue(existingId);

      const id1 = getUserIdentifier();
      const id2 = getUserIdentifier();
      expect(id1).toBe(id2);
      expect(id1).toBe(existingId);
    });
  });

  describe('sanitizeInput', () => {
    it('should remove script tags', () => {
      const input = '<script>alert("xss")</script>Hello';
      const result = sanitizeInput(input);

      expect(result).not.toContain('<script>');
      expect(result).not.toContain('</script>');
      expect(result).toContain('Hello');
    });

    it('should remove iframe tags', () => {
      const input = '<iframe src="evil.com"></iframe>Content';
      const result = sanitizeInput(input);

      expect(result).not.toContain('<iframe>');
      expect(result).not.toContain('</iframe>');
      expect(result).toContain('Content');
    });

    it('should remove javascript: protocol', () => {
      const input = '<a href="javascript:alert(1)">Click</a>';
      const result = sanitizeInput(input);

      expect(result).not.toContain('javascript:');
    });

    it('should remove event handlers', () => {
      const input = '<div onclick="alert(1)">Content</div>';
      const result = sanitizeInput(input);

      expect(result).not.toContain('onclick=');
    });

    it('should trim whitespace', () => {
      const input = '   Hello World   ';
      const result = sanitizeInput(input);

      expect(result).toBe('Hello World');
    });

    it('should handle empty string', () => {
      const input = '';
      const result = sanitizeInput(input);

      expect(result).toBe('');
    });

    it('should preserve safe HTML tags', () => {
      const input = '<p>Hello <strong>World</strong></p>';
      const result = sanitizeInput(input);

      // sanitizeInput only removes dangerous content, not all HTML
      expect(result).toContain('Hello');
      expect(result).toContain('World');
    });
  });

  describe('Enhanced Edge Cases and Error Handling', () => {
    beforeEach(() => {
      vi.clearAllMocks();
      localStorageMock.getItem.mockClear();
      localStorageMock.setItem.mockClear();
    });

    describe('Validation Error Handling', () => {
      it('should handle non-ZodError in validateContactForm', () => {
        // Mock contactFormSchema.parse to throw a non-ZodError
        const originalParse = contactFormSchema.parse;
        contactFormSchema.parse = vi.fn().mockImplementation(() => {
          throw new Error('Generic error');
        });

        const result = validateContactForm({
          name: 'Test',
          email: 'test@test.com',
          message: 'Valid message',
        });

        expect(result.success).toBe(false);
        if (!result.success) {
          expect(result.errors).toEqual({ _form: 'Error de validación' });
        }

        // Restore original function
        contactFormSchema.parse = originalParse;
      });

      it('should handle non-ZodError in validateNewsletterForm', () => {
        // Mock newsletterSchema.parse to throw a non-ZodError
        const originalParse = newsletterSchema.parse;
        newsletterSchema.parse = vi.fn().mockImplementation(() => {
          throw new Error('Generic error');
        });

        const result = validateNewsletterForm({
          email: 'test@test.com',
          consent: true,
        });

        expect(result.success).toBe(false);
        if (!result.success) {
          expect(result.errors).toEqual({ _form: 'Error de validación' });
        }

        // Restore original function
        newsletterSchema.parse = originalParse;
      });
    });

    describe('FormSpree Integration', () => {
      afterEach(() => {
        vi.mocked(fetch).mockRestore();
      });

      it('should successfully submit to FormSpree', async () => {
        const mockResponse = {
          ok: true,
          json: vi.fn().mockResolvedValue({ success: true }),
        } as unknown as Response;
        vi.mocked(fetch).mockResolvedValue(mockResponse);

        const formData = {
          name: 'John Doe',
          email: 'john@example.com',
          message: 'Test message',
        };

        const result = await submitToFormSpree('test-form-id', formData);

        expect(fetch).toHaveBeenCalledWith(
          'https://formspree.io/f/test-form-id',
          {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
            },
            body: JSON.stringify(formData),
          }
        );

        expect(result).toEqual({
          success: true,
          message: '¡Gracias! Tu mensaje ha sido enviado correctamente.',
        });
      });

      it('should handle FormSpree server errors', async () => {
        const mockResponse = {
          ok: false,
          status: 500,
        } as unknown as Response;
        vi.mocked(fetch).mockResolvedValue(mockResponse);

        const formData = {
          name: 'John Doe',
          email: 'john@example.com',
          message: 'Test message',
        };

        const result = await submitToFormSpree('test-form-id', formData);

        expect(result).toEqual({
          success: false,
          message: 'Error al enviar el mensaje. Por favor intenta de nuevo.',
        });
      });

      it('should handle network errors', async () => {
        vi.mocked(fetch).mockRejectedValue(new Error('Network error'));

        const formData = {
          name: 'John Doe',
          email: 'john@example.com',
          message: 'Test message',
        };

        const result = await submitToFormSpree('test-form-id', formData);

        expect(result).toEqual({
          success: false,
          message: 'Error al enviar el mensaje. Por favor intenta de nuevo.',
        });
      });

      it('should handle timeout errors', async () => {
        vi.mocked(fetch).mockRejectedValue(new Error('Request timeout'));

        const formData = {
          name: 'John Doe',
          email: 'john@example.com',
          message: 'Test message',
        };

        const result = await submitToFormSpree('test-form-id', formData);

        expect(result).toEqual({
          success: false,
          message: 'Error al enviar el mensaje. Por favor intenta de nuevo.',
        });
      });

      it('should handle CORS errors', async () => {
        vi.mocked(fetch).mockRejectedValue(new Error('CORS error'));

        const formData = {
          name: 'John Doe',
          email: 'john@example.com',
          message: 'Test message',
        };

        const result = await submitToFormSpree('test-form-id', formData);

        expect(result).toEqual({
          success: false,
          message: 'Error al enviar el mensaje. Por favor intenta de nuevo.',
        });
      });
    });

    describe('Rate Limiter', () => {
      beforeEach(() => {
        // Reset the rate limiter before each test
        formRateLimiter.reset('test-user');
        vi.useFakeTimers();
      });

      afterEach(() => {
        vi.useRealTimers();
      });

      it('should allow attempts under the limit', () => {
        const userId = 'test-user';

        expect(formRateLimiter.canAttempt(userId)).toBe(true);
        expect(formRateLimiter.canAttempt(userId)).toBe(true);
        expect(formRateLimiter.canAttempt(userId)).toBe(true);
      });

      it('should block attempts over the limit', () => {
        const userId = 'test-user';

        // Use up all attempts (default is 3 per minute)
        expect(formRateLimiter.canAttempt(userId)).toBe(true);
        expect(formRateLimiter.canAttempt(userId)).toBe(true);
        expect(formRateLimiter.canAttempt(userId)).toBe(true);

        // Fourth attempt should be blocked
        expect(formRateLimiter.canAttempt(userId)).toBe(false);
      });

      it('should reset rate limit after time window', () => {
        const userId = 'test-user';

        // Use up all attempts
        expect(formRateLimiter.canAttempt(userId)).toBe(true);
        expect(formRateLimiter.canAttempt(userId)).toBe(true);
        expect(formRateLimiter.canAttempt(userId)).toBe(true);
        expect(formRateLimiter.canAttempt(userId)).toBe(false);

        // Advance time by more than the window (60 seconds)
        vi.advanceTimersByTime(61000);

        // Should allow attempts again
        expect(formRateLimiter.canAttempt(userId)).toBe(true);
      });

      it('should handle different users independently', () => {
        const user1 = 'user-1';
        const user2 = 'user-2';

        // Use up attempts for user1
        expect(formRateLimiter.canAttempt(user1)).toBe(true);
        expect(formRateLimiter.canAttempt(user1)).toBe(true);
        expect(formRateLimiter.canAttempt(user1)).toBe(true);
        expect(formRateLimiter.canAttempt(user1)).toBe(false);

        // user2 should still be able to attempt
        expect(formRateLimiter.canAttempt(user2)).toBe(true);
        expect(formRateLimiter.canAttempt(user2)).toBe(true);
      });

      it('should manually reset user attempts', () => {
        const userId = 'test-user';

        // Use up attempts
        expect(formRateLimiter.canAttempt(userId)).toBe(true);
        expect(formRateLimiter.canAttempt(userId)).toBe(true);
        expect(formRateLimiter.canAttempt(userId)).toBe(true);
        expect(formRateLimiter.canAttempt(userId)).toBe(false);

        // Reset and try again
        formRateLimiter.reset(userId);
        expect(formRateLimiter.canAttempt(userId)).toBe(true);
      });

      it('should filter out old attempts within window', () => {
        const userId = 'test-user';

        // First attempt
        expect(formRateLimiter.canAttempt(userId)).toBe(true);

        // Advance time by 30 seconds (still within window)
        vi.advanceTimersByTime(30000);

        // Second and third attempts
        expect(formRateLimiter.canAttempt(userId)).toBe(true);
        expect(formRateLimiter.canAttempt(userId)).toBe(true);

        // Should be blocked now
        expect(formRateLimiter.canAttempt(userId)).toBe(false);

        // Advance time by another 40 seconds (total 70 seconds, first attempt should be filtered out)
        vi.advanceTimersByTime(40000);

        // Should allow one more attempt now (first attempt is filtered out)
        expect(formRateLimiter.canAttempt(userId)).toBe(true);
      });
    });

    describe('getUserIdentifier Edge Cases', () => {
      it('should create new identifier when localStorage is empty', () => {
        localStorageMock.getItem.mockReturnValue(null);

        const identifier = getUserIdentifier();

        expect(typeof identifier).toBe('string');
        expect(identifier.length).toBeGreaterThan(0);
        expect(localStorageMock.setItem).toHaveBeenCalledWith(
          'formUserId',
          identifier
        );
      });

      it('should return existing identifier from localStorage', () => {
        const existingId = 'existing-user-id';
        localStorageMock.getItem.mockReturnValue(existingId);

        const identifier = getUserIdentifier();

        expect(identifier).toBe(existingId);
        expect(localStorageMock.setItem).not.toHaveBeenCalled();
      });
    });
  });
});
