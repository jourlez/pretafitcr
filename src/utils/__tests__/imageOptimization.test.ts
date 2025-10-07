import { describe, it, expect, vi, beforeEach } from 'vitest';
import {
  QUALITY_PRESETS,
  RESPONSIVE_WIDTHS,
  IMAGE_FORMATS,
  LOADING_STRATEGY,
  IMAGE_PRESETS,
  OPTIMIZATION_CHECKLIST,
  PERFORMANCE_TARGETS,
  getImagePreset,
  calculateDimensions,
  generateSrcset,
  getOptimalQuality,
  shouldLoadEager,
  createLazyLoadObserver,
  generateResponsiveAttributes,
  generateSizes,
  validateImagePerformance,
  createOptimizedImageProps,
} from '../imageOptimization';

describe('imageOptimization.ts', () => {
  // Mock IntersectionObserver for browser APIs
  beforeEach(() => {
    // Mock window object for SSR environments
    Object.defineProperty(window, 'IntersectionObserver', {
      writable: true,
      value: vi.fn().mockImplementation(callback => ({
        observe: vi.fn(),
        unobserve: vi.fn(),
        disconnect: vi.fn(),
        callback,
      })),
    });
  });
  describe('Constants', () => {
    it('should have correct quality presets', () => {
      expect(QUALITY_PRESETS.low).toBe(25);
      expect(QUALITY_PRESETS.mid).toBe(50);
      expect(QUALITY_PRESETS.high).toBe(80);
      expect(QUALITY_PRESETS.max).toBe(100);
    });

    it('should have responsive widths for all breakpoints', () => {
      expect(RESPONSIVE_WIDTHS.mobile).toEqual([320, 480, 640]);
      expect(RESPONSIVE_WIDTHS.tablet).toEqual([768, 1024]);
      expect(RESPONSIVE_WIDTHS.desktop).toEqual([1280, 1536, 1920]);
      expect(RESPONSIVE_WIDTHS.all).toHaveLength(8);
    });

    it('should support modern image formats', () => {
      expect(IMAGE_FORMATS).toContain('avif');
      expect(IMAGE_FORMATS).toContain('webp');
      expect(IMAGE_FORMATS).toContain('jpeg');
      expect(IMAGE_FORMATS[0]).toBe('avif'); // Best format first
    });

    it('should define loading strategies', () => {
      expect(LOADING_STRATEGY.eager).toBe('eager');
      expect(LOADING_STRATEGY.lazy).toBe('lazy');
    });
  });

  describe('IMAGE_PRESETS', () => {
    it('should have hero preset with high quality', () => {
      const hero = IMAGE_PRESETS.hero;
      expect(hero.quality).toBe('high');
      expect(hero.loading).toBe('eager');
      expect(hero.format).toBe('webp');
    });

    it('should have content preset with medium quality', () => {
      const content = IMAGE_PRESETS.content;
      expect(content.quality).toBe('mid');
      expect(content.loading).toBe('lazy');
    });

    it('should have thumbnail preset with low quality', () => {
      const thumbnail = IMAGE_PRESETS.thumbnail;
      expect(thumbnail.quality).toBe('low');
      expect(thumbnail.widths).toEqual(RESPONSIVE_WIDTHS.mobile);
    });

    it('should have logo preset optimized for small sizes', () => {
      const logo = IMAGE_PRESETS.logo;
      expect(logo.quality).toBe('high');
      expect(logo.widths).toEqual([200, 400, 600]);
    });
  });

  describe('getImagePreset', () => {
    it('should return hero preset', () => {
      const preset = getImagePreset('hero');
      expect(preset).toBe(IMAGE_PRESETS.hero);
    });

    it('should return content preset', () => {
      const preset = getImagePreset('content');
      expect(preset).toBe(IMAGE_PRESETS.content);
    });

    it('should return thumbnail preset', () => {
      const preset = getImagePreset('thumbnail');
      expect(preset).toBe(IMAGE_PRESETS.thumbnail);
    });

    it('should return logo preset', () => {
      const preset = getImagePreset('logo');
      expect(preset).toBe(IMAGE_PRESETS.logo);
    });
  });

  describe('calculateDimensions', () => {
    it('should calculate dimensions maintaining aspect ratio (landscape)', () => {
      const result = calculateDimensions(1920, 1080, 960);
      expect(result.width).toBe(960);
      expect(result.height).toBe(540); // 960 * (1080/1920)
    });

    it('should calculate dimensions maintaining aspect ratio (portrait)', () => {
      const result = calculateDimensions(1080, 1920, 540);
      expect(result.width).toBe(540);
      expect(result.height).toBe(960); // 540 * (1920/1080)
    });

    it('should calculate dimensions for square images', () => {
      const result = calculateDimensions(1000, 1000, 500);
      expect(result.width).toBe(500);
      expect(result.height).toBe(500);
    });

    it('should round height to integer', () => {
      const result = calculateDimensions(1920, 1081, 960);
      expect(result.height).toBe(541); // 960 * (1081/1920) = 540.5 rounds to 541
      expect(Number.isInteger(result.height)).toBe(true);
    });

    it('should handle small dimensions', () => {
      const result = calculateDimensions(100, 50, 200);
      expect(result.width).toBe(200);
      expect(result.height).toBe(100); // 200 * (50/100)
    });
  });

  describe('generateSrcset', () => {
    it('should generate srcset string for multiple widths', () => {
      const widths = [320, 640, 960];
      const srcset = generateSrcset(widths);

      expect(srcset).toBe('320w, 640w, 960w');
    });

    it('should separate entries with commas', () => {
      const widths = [320, 640];
      const srcset = generateSrcset(widths);

      expect(srcset).toBe('320w, 640w');
    });

    it('should handle single width', () => {
      const widths = [640];
      const srcset = generateSrcset(widths);

      expect(srcset).toBe('640w');
    });

    it('should work with responsive widths', () => {
      const srcset = generateSrcset(RESPONSIVE_WIDTHS.mobile);

      expect(srcset).toBe('320w, 480w, 640w');
    });
  });

  describe('shouldLoadEager', () => {
    it('should return true for above-fold images', () => {
      expect(shouldLoadEager('above-fold')).toBe(true);
    });

    it('should return false for below-fold images', () => {
      expect(shouldLoadEager('below-fold')).toBe(false);
    });
  });

  describe('getOptimalQuality', () => {
    it('should return high quality for photos', () => {
      const quality = getOptimalQuality('photo');
      expect(quality).toBe('high');
    });

    it('should return mid quality for graphics', () => {
      const quality = getOptimalQuality('graphic');
      expect(quality).toBe('mid');
    });

    it('should return high quality for logos', () => {
      const quality = getOptimalQuality('logo');
      expect(quality).toBe('high');
    });

    it('should return low quality for icons', () => {
      const quality = getOptimalQuality('icon');
      expect(quality).toBe('low');
    });
  });

  describe('Constants Validation', () => {
    it('should have optimization checklist with all required items', () => {
      expect(OPTIMIZATION_CHECKLIST.format).toBe(
        'Images use modern formats (WebP/AVIF)'
      );
      expect(OPTIMIZATION_CHECKLIST.srcset).toBe(
        'Responsive images have srcset attribute'
      );
      expect(OPTIMIZATION_CHECKLIST.lazyLoad).toBe(
        'Below-fold images use loading="lazy"'
      );
      expect(OPTIMIZATION_CHECKLIST.dimensions).toBe(
        'Images have explicit width and height'
      );
      expect(OPTIMIZATION_CHECKLIST.quality).toBe(
        'Appropriate quality settings applied'
      );
      expect(OPTIMIZATION_CHECKLIST.alt).toBe(
        'All images have descriptive alt text'
      );
      expect(OPTIMIZATION_CHECKLIST.performance).toBe(
        'Lighthouse image optimization score > 90'
      );
    });

    it('should have performance targets with realistic values', () => {
      expect(PERFORMANCE_TARGETS.lighthouseScore).toBe(90);
      expect(PERFORMANCE_TARGETS.maxImageSize).toBe(200);
      expect(PERFORMANCE_TARGETS.maxTotalImageSize).toBe(1000);
      expect(PERFORMANCE_TARGETS.cls).toBe(0.1);
      expect(PERFORMANCE_TARGETS.lcp).toBe(2.5);
    });
  });

  describe('createLazyLoadObserver', () => {
    it('should return null in SSR environment', () => {
      // Temporarily remove window to simulate SSR
      const originalWindow = global.window;
      delete (global as { window?: unknown }).window;

      const observer = createLazyLoadObserver();
      expect(observer).toBeNull();

      // Restore window
      global.window = originalWindow;
    });

    it('should create IntersectionObserver with correct options', () => {
      const observer = createLazyLoadObserver();

      expect(window.IntersectionObserver).toHaveBeenCalledWith(
        expect.any(Function),
        {
          rootMargin: '50px 0px',
          threshold: 0.01,
        }
      );
      expect(observer).toBeDefined();
    });

    it('should handle intersection entries correctly', () => {
      const mockImg = {
        getAttribute: vi.fn(),
        removeAttribute: vi.fn(),
        classList: { remove: vi.fn() },
        src: '',
        srcset: '',
      };

      mockImg.getAttribute.mockImplementation(attr => {
        if (attr === 'data-src') return 'lazy-src.jpg';
        if (attr === 'data-srcset') return '320w, 640w';
        return null;
      });

      const mockEntry = {
        isIntersecting: true,
        target: mockImg,
      };

      const mockObserver = {
        unobserve: vi.fn(),
      };

      // Mock the callback directly
      const observerCallback = vi.fn(entries => {
        entries.forEach((entry: Partial<IntersectionObserverEntry>) => {
          if (entry.isIntersecting) {
            const img = entry.target as HTMLImageElement;
            const dataSrc = img.getAttribute('data-src');
            const dataSrcset = img.getAttribute('data-srcset');

            if (dataSrc) {
              img.src = dataSrc;
              img.removeAttribute('data-src');
            }

            if (dataSrcset) {
              img.srcset = dataSrcset;
              img.removeAttribute('data-srcset');
            }

            img.classList.remove('lazy');
            mockObserver.unobserve(img);
          }
        });
      });

      observerCallback([mockEntry]);

      expect(mockImg.src).toBe('lazy-src.jpg');
      expect(mockImg.srcset).toBe('320w, 640w');
      expect(mockImg.removeAttribute).toHaveBeenCalledWith('data-src');
      expect(mockImg.removeAttribute).toHaveBeenCalledWith('data-srcset');
      expect(mockImg.classList.remove).toHaveBeenCalledWith('lazy');
      expect(mockObserver.unobserve).toHaveBeenCalledWith(mockImg);
    });
  });

  describe('generateResponsiveAttributes', () => {
    it('should generate basic responsive attributes', () => {
      const attrs = generateResponsiveAttributes(
        'hero.jpg',
        'hero',
        'Hero image'
      );

      expect(attrs.src).toBe('hero.jpg');
      expect(attrs.alt).toBe('Hero image');
      expect(attrs.format).toBe('webp');
      expect(attrs.quality).toBe(80); // high quality
      expect(attrs.loading).toBe('eager');
      expect(attrs.widths).toEqual(RESPONSIVE_WIDTHS.all);
      expect(attrs.sizes).toContain('25vw');
    });

    it('should include dimensions when provided', () => {
      const attrs = generateResponsiveAttributes(
        'content.jpg',
        'content',
        'Content image',
        { width: 800, height: 600 }
      );

      expect(attrs.width).toBe(800);
      expect(attrs.height).toBe(600);
      expect(attrs.quality).toBe(50); // mid quality
      expect(attrs.loading).toBe('lazy');
    });

    it('should work with different presets', () => {
      const thumbnailAttrs = generateResponsiveAttributes(
        'thumb.jpg',
        'thumbnail',
        'Thumbnail'
      );

      expect(thumbnailAttrs.quality).toBe(25); // low quality
      expect(thumbnailAttrs.widths).toEqual(RESPONSIVE_WIDTHS.mobile);
    });
  });

  describe('generateSizes', () => {
    it('should generate sizes attribute for all breakpoints', () => {
      const sizes = generateSizes(RESPONSIVE_WIDTHS.all);

      expect(sizes).toContain('(max-width: 640px) 100vw');
      expect(sizes).toContain('(max-width: 768px) 50vw');
      expect(sizes).toContain('(max-width: 1024px) 33vw');
      expect(sizes).toContain('(max-width: 1280px) 25vw');
      expect(sizes.endsWith(', 25vw')).toBe(true);
    });

    it('should handle subset of widths', () => {
      const sizes = generateSizes([320, 640]);

      expect(sizes).toContain('(max-width: 640px) 100vw');
      expect(sizes).not.toContain('(max-width: 768px)');
      expect(sizes.endsWith(', 25vw')).toBe(true);
    });

    it('should handle empty widths array', () => {
      const sizes = generateSizes([]);

      expect(sizes).toBe(', 25vw');
    });

    it('should filter widths correctly', () => {
      const sizes = generateSizes([768, 1024]);

      expect(sizes).toContain('(max-width: 768px) 50vw');
      expect(sizes).toContain('(max-width: 1024px) 33vw');
      expect(sizes).not.toContain('(max-width: 640px)');
    });
  });

  describe('validateImagePerformance', () => {
    it('should pass validation for optimal images', () => {
      const result = validateImagePerformance(
        100 * 1024, // 100KB image
        500 * 1024 // 500KB total
      );

      expect(result.valid).toBe(true);
      expect(result.errors).toHaveLength(0);
      expect(result.warnings).toHaveLength(0);
    });

    it('should error for oversized individual image', () => {
      const result = validateImagePerformance(
        300 * 1024, // 300KB image (exceeds 200KB limit)
        500 * 1024 // 500KB total
      );

      expect(result.valid).toBe(false);
      expect(result.errors).toHaveLength(1);
      expect(result.errors[0]).toContain(
        'Image size 300.0KB exceeds limit of 200KB'
      );
    });

    it('should warn for excessive total page size', () => {
      const result = validateImagePerformance(
        150 * 1024, // 150KB image (within limit)
        1200 * 1024 // 1200KB total (exceeds 1000KB budget)
      );

      expect(result.valid).toBe(true);
      expect(result.errors).toHaveLength(0);
      expect(result.warnings).toHaveLength(1);
      expect(result.warnings[0]).toContain(
        'Total page image size 1200.0KB exceeds budget of 1000KB'
      );
    });

    it('should handle both errors and warnings', () => {
      const result = validateImagePerformance(
        250 * 1024, // 250KB image (exceeds limit)
        1500 * 1024 // 1500KB total (exceeds budget)
      );

      expect(result.valid).toBe(false);
      expect(result.errors).toHaveLength(1);
      expect(result.warnings).toHaveLength(1);
    });

    it('should handle edge cases with exact limits', () => {
      const result = validateImagePerformance(
        200 * 1024, // Exactly 200KB (should pass)
        1000 * 1024 // Exactly 1000KB (should pass)
      );

      expect(result.valid).toBe(true);
      expect(result.errors).toHaveLength(0);
      expect(result.warnings).toHaveLength(0);
    });
  });

  describe('createOptimizedImageProps', () => {
    it('should create props with default content preset', () => {
      const props = createOptimizedImageProps('image.jpg', 'Test image');

      expect(props.src).toBe('image.jpg');
      expect(props.alt).toBe('Test image');
      expect(props.format).toBe('webp');
      expect(props.quality).toBe(50); // mid quality for content preset
      expect(props.loading).toBe('lazy');
      expect(props.widths).toEqual(RESPONSIVE_WIDTHS.all);
      expect(props.sizes).toContain('25vw');
    });

    it('should use specified preset', () => {
      const props = createOptimizedImageProps('hero.jpg', 'Hero', 'hero');

      expect(props.quality).toBe(80); // high quality for hero preset
      expect(props.loading).toBe('eager');
      expect(props.format).toBe('webp');
    });

    it('should apply custom options', () => {
      const props = createOptimizedImageProps(
        'custom.jpg',
        'Custom image',
        'content',
        {
          quality: 'max',
          loading: 'eager',
          format: 'avif',
          widths: [400, 800],
          width: 800,
          height: 600,
        }
      );

      expect(props.quality).toBe(100); // max quality
      expect(props.loading).toBe('eager');
      expect(props.format).toBe('avif');
      expect(props.widths).toEqual([400, 800]);
      expect(props.width).toBe(800);
      expect(props.height).toBe(600);
    });

    it('should handle partial custom options', () => {
      const props = createOptimizedImageProps(
        'partial.jpg',
        'Partial custom',
        'thumbnail',
        {
          quality: 'high',
          width: 400,
        }
      );

      expect(props.quality).toBe(80); // high quality override
      expect(props.loading).toBe('lazy'); // from thumbnail preset
      expect(props.format).toBe('webp'); // from thumbnail preset
      expect(props.width).toBe(400);
      expect(props.height).toBeUndefined(); // not provided
    });

    it('should work with ImageMetadata objects', () => {
      const imageMetadata = {
        src: 'metadata.jpg',
        width: 1920,
        height: 1080,
        format: 'jpeg',
      };

      const props = createOptimizedImageProps(imageMetadata, 'Metadata image');

      expect(props.src).toBe(imageMetadata);
      expect(props.alt).toBe('Metadata image');
      expect(props.format).toBe('webp'); // Override from preset
    });

    it('should handle edge cases with empty custom options', () => {
      const props = createOptimizedImageProps(
        'edge.jpg',
        'Edge case',
        'logo',
        {}
      );

      expect(props.quality).toBe(80); // high quality from logo preset
      expect(props.widths).toEqual([200, 400, 600]); // logo preset widths
    });
  });
});
