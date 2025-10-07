/**
 * Form Handling Utilities for Static Site
 *
 * Since the site uses static output mode (GitHub Pages), we can't use Astro Actions.
 * Instead, this provides client-side form validation and submission handling.
 *
 * Options for static sites:
 * 1. FormSpree (free tier available)
 * 2. Netlify Forms (if using Netlify)
 * 3. EmailJS (client-side email sending)
 * 4. Custom API endpoint
 */

import { z } from 'zod';
import { logger } from './logger';

/**
 * Contact form schema
 */
export const contactFormSchema = z.object({
  name: z
    .string()
    .min(2, 'El nombre debe tener al menos 2 caracteres')
    .max(100, 'El nombre no puede exceder 100 caracteres'),
  email: z.string().email('Por favor ingrese un email válido').toLowerCase(),
  phone: z
    .string()
    .regex(/^[\d\s\-+()]+$/, 'Número de teléfono inválido')
    .optional()
    .or(z.literal('')),
  message: z
    .string()
    .min(10, 'El mensaje debe tener al menos 10 caracteres')
    .max(1000, 'El mensaje no puede exceder 1000 caracteres'),
});

export type ContactFormData = z.infer<typeof contactFormSchema>;

/**
 * Newsletter subscription schema
 */
export const newsletterSchema = z.object({
  email: z.string().email('Por favor ingrese un email válido').toLowerCase(),
  consent: z
    .boolean()
    .refine(val => val === true, 'Debe aceptar recibir emails'),
});

export type NewsletterData = z.infer<typeof newsletterSchema>;

/**
 * Validate form data
 */
export function validateContactForm(
  data: unknown
):
  | { success: true; data: ContactFormData }
  | { success: false; errors: Record<string, string> } {
  try {
    const validated = contactFormSchema.parse(data);
    return { success: true, data: validated };
  } catch (error) {
    if (error instanceof z.ZodError) {
      const errors: Record<string, string> = {};
      error.errors.forEach(err => {
        const path = err.path.join('.');
        errors[path] = err.message;
      });
      return { success: false, errors };
    }
    return { success: false, errors: { _form: 'Error de validación' } };
  }
}

/**
 * Validate newsletter form data
 */
export function validateNewsletterForm(
  data: unknown
):
  | { success: true; data: NewsletterData }
  | { success: false; errors: Record<string, string> } {
  try {
    const validated = newsletterSchema.parse(data);
    return { success: true, data: validated };
  } catch (error) {
    if (error instanceof z.ZodError) {
      const errors: Record<string, string> = {};
      error.errors.forEach(err => {
        const path = err.path.join('.');
        errors[path] = err.message;
      });
      return { success: false, errors };
    }
    return { success: false, errors: { _form: 'Error de validación' } };
  }
}

/**
 * Submit form to FormSpree (static form backend)
 * Sign up at https://formspree.io/ for free tier
 */
export async function submitToFormSpree(
  formId: string,
  data: ContactFormData
): Promise<{ success: boolean; message: string }> {
  try {
    const response = await fetch(`https://formspree.io/f/${formId}`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(data),
    });

    if (!response.ok) {
      throw new Error('Error al enviar el formulario');
    }

    return {
      success: true,
      message: '¡Gracias! Tu mensaje ha sido enviado correctamente.',
    };
  } catch (error) {
    logger.error({ err: error }, 'FormSpree error');
    return {
      success: false,
      message: 'Error al enviar el mensaje. Por favor intenta de nuevo.',
    };
  }
}

/**
 * Rate limiting for client-side spam prevention
 */
class RateLimiter {
  private attempts: Map<string, number[]> = new Map();
  private maxAttempts: number;
  private windowMs: number;

  constructor(maxAttempts = 3, windowMs = 60000) {
    // 3 attempts per minute
    this.maxAttempts = maxAttempts;
    this.windowMs = windowMs;
  }

  canAttempt(identifier: string): boolean {
    const now = Date.now();
    const attempts = this.attempts.get(identifier) || [];

    // Filter out old attempts
    const recentAttempts = attempts.filter(time => now - time < this.windowMs);

    if (recentAttempts.length >= this.maxAttempts) {
      return false;
    }

    // Record this attempt
    recentAttempts.push(now);
    this.attempts.set(identifier, recentAttempts);
    return true;
  }

  reset(identifier: string): void {
    this.attempts.delete(identifier);
  }
}

export const formRateLimiter = new RateLimiter();

/**
 * Get user identifier for rate limiting (uses localStorage)
 */
export function getUserIdentifier(): string {
  let userId = localStorage.getItem('formUserId');
  if (!userId) {
    userId = Math.random().toString(36).substring(2, 15);
    localStorage.setItem('formUserId', userId);
  }
  return userId;
}

/**
 * Honeypot field checker (spam prevention)
 */
export function checkHoneypot(honeypotValue: string): boolean {
  // If honeypot field has value, it's likely a bot
  return honeypotValue === '';
}

/**
 * Sanitize user input
 */
export function sanitizeInput(input: string): string {
  return input
    .trim()
    .replace(/<script[^>]*>.*?<\/script>/gi, '')
    .replace(/<iframe[^>]*>.*?<\/iframe>/gi, '')
    .replace(/javascript:/gi, '')
    .replace(/on\w+\s*=/gi, '');
}

/**
 * Form submission states
 */
export type FormState =
  | { status: 'idle' }
  | { status: 'submitting' }
  | { status: 'success'; message: string }
  | { status: 'error'; message: string; errors?: Record<string, string> };
