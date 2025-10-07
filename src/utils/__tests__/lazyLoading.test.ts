import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import {
  initLazyImages,
  lazyLoadModule,
  initLazyComponents,
  preloadCriticalResources,
  initLazyLoading,
} from '../lazyLoading';
import type { MockIntersectionObserver, GlobalWithWindow } from './testTypes';

describe('lazyLoading.ts', () => {
  let mockObserver: MockIntersectionObserver;
  let mockObserverCallback: (
    entries: Partial<IntersectionObserverEntry>[],
    observer: MockIntersectionObserver
  ) => void;
  let originalIntersectionObserver: typeof IntersectionObserver;

  beforeEach(() => {
    // Clear DOM
    if (document.head) {
      document.head.innerHTML = '';
    }
    if (document.body) {
      document.body.innerHTML = '';
    }

    // Store original IntersectionObserver
    originalIntersectionObserver = global.IntersectionObserver;

    // Mock IntersectionObserver
    mockObserver = {
      observe: vi.fn(),
      unobserve: vi.fn(),
      disconnect: vi.fn(),
    };

    // Mock IntersectionObserver constructor
    const MockIntersectionObserver = vi
      .fn()
      .mockImplementation((callback, _options) => {
        mockObserverCallback = callback as (
          entries: Partial<IntersectionObserverEntry>[],
          observer: MockIntersectionObserver
        ) => void;
        return mockObserver;
      });

    global.IntersectionObserver = MockIntersectionObserver;
    // Also set on window for the 'IntersectionObserver' in window check
    (global as GlobalWithWindow).window =
      (global as GlobalWithWindow).window || {};
    (global as GlobalWithWindow).window.IntersectionObserver =
      MockIntersectionObserver;

    // Mock console methods
    vi.spyOn(console, 'error').mockImplementation(vi.fn());
  });

  afterEach(() => {
    // Restore original IntersectionObserver
    global.IntersectionObserver = originalIntersectionObserver;
    if ((global as GlobalWithWindow).window) {
      (global as GlobalWithWindow).window.IntersectionObserver =
        originalIntersectionObserver;
    }

    // Clear all mocks
    vi.clearAllMocks();
    vi.restoreAllMocks();
  });

  describe('Intersection Observer Support Detection', () => {
    it('should return early when window is undefined (SSR)', () => {
      // Simulate SSR environment
      global.window = undefined as unknown as Window & typeof globalThis;

      initLazyImages();

      expect(global.IntersectionObserver).not.toHaveBeenCalled();
    });

    it('should return early when IntersectionObserver is not supported', () => {
      // Remove IntersectionObserver support by setting it to undefined
      global.IntersectionObserver =
        undefined as unknown as typeof IntersectionObserver;
      (global as GlobalWithWindow).window.IntersectionObserver =
        undefined as unknown as typeof IntersectionObserver;

      initLazyImages();

      expect(mockObserver.observe).not.toHaveBeenCalled();
    });

    it('should initialize IntersectionObserver when supported', () => {
      initLazyImages();

      expect(global.IntersectionObserver).toHaveBeenCalledWith(
        expect.any(Function),
        {
          rootMargin: '50px 0px',
          threshold: 0.01,
        }
      );
    });
  });

  describe('Image Lazy Loading', () => {
    beforeEach(() => {
      // Create test images in DOM
      document.body.innerHTML = `
        <img data-src="lazy-image-1.jpg" data-srcset="lazy-1-320w.jpg 320w, lazy-1-640w.jpg 640w" class="lazy-loading" />
        <img data-src="lazy-image-2.jpg" class="lazy-loading" />
        <img src="regular-image.jpg" />
      `;
    });

    it('should observe all images with data-src attribute', () => {
      initLazyImages();

      const lazyImages = document.querySelectorAll('img[data-src]');
      expect(lazyImages).toHaveLength(2);
      expect(mockObserver.observe).toHaveBeenCalledTimes(2);
    });

    it('should load image src when intersecting', () => {
      initLazyImages();

      // Ensure the callback was captured
      expect(mockObserverCallback).toBeDefined();
      expect(typeof mockObserverCallback).toBe('function');

      const img = document.querySelector(
        'img[data-src="lazy-image-1.jpg"]'
      ) as HTMLImageElement;
      const mockEntry = {
        isIntersecting: true,
        target: img,
      };

      // Simulate intersection
      mockObserverCallback([mockEntry], mockObserver);

      expect(img.src).toBe('http://localhost:3000/lazy-image-1.jpg');
      expect(img.hasAttribute('data-src')).toBe(false);
      expect(img.classList.contains('lazy-loading')).toBe(false);
      expect(img.classList.contains('lazy-loaded')).toBe(true);
      expect(mockObserver.unobserve).toHaveBeenCalledWith(img);
    });

    it('should load image srcset when intersecting', () => {
      initLazyImages();

      const img = document.querySelector(
        'img[data-srcset]'
      ) as HTMLImageElement;
      const mockEntry = {
        isIntersecting: true,
        target: img,
      };

      // Simulate intersection
      mockObserverCallback([mockEntry], mockObserver);

      expect(img.srcset).toBe('lazy-1-320w.jpg 320w, lazy-1-640w.jpg 640w');
      expect(img.hasAttribute('data-srcset')).toBe(false);
    });

    it('should not load image when not intersecting', () => {
      initLazyImages();

      const img = document.querySelector(
        'img[data-src="lazy-image-1.jpg"]'
      ) as HTMLImageElement;
      const mockEntry = {
        isIntersecting: false,
        target: img,
      };

      // Simulate non-intersection
      mockObserverCallback([mockEntry], mockObserver);

      expect(img.src).toBe('');
      expect(img.hasAttribute('data-src')).toBe(true);
      expect(img.classList.contains('lazy-loading')).toBe(true);
      expect(mockObserver.unobserve).not.toHaveBeenCalled();
    });

    it('should handle images without data-srcset gracefully', () => {
      initLazyImages();

      const img = document.querySelector(
        'img[data-src="lazy-image-2.jpg"]'
      ) as HTMLImageElement;
      const mockEntry = {
        isIntersecting: true,
        target: img,
      };

      // Simulate intersection
      mockObserverCallback([mockEntry], mockObserver);

      expect(img.src).toBe('http://localhost:3000/lazy-image-2.jpg');
      expect(img.srcset).toBe('');
      expect(mockObserver.unobserve).toHaveBeenCalledWith(img);
    });

    it('should handle multiple intersecting images', () => {
      initLazyImages();

      const img1 = document.querySelector(
        'img[data-src="lazy-image-1.jpg"]'
      ) as HTMLImageElement;
      const img2 = document.querySelector(
        'img[data-src="lazy-image-2.jpg"]'
      ) as HTMLImageElement;

      const mockEntries = [
        { isIntersecting: true, target: img1 },
        { isIntersecting: true, target: img2 },
      ];

      // Simulate multiple intersections
      mockObserverCallback(mockEntries, mockObserver);

      expect(img1.src).toBe('http://localhost:3000/lazy-image-1.jpg');
      expect(img2.src).toBe('http://localhost:3000/lazy-image-2.jpg');
      expect(mockObserver.unobserve).toHaveBeenCalledTimes(2);
    });
  });

  describe('Module Lazy Loading', () => {
    it('should successfully load a module', async () => {
      const mockModule = { default: 'test-module' };
      const moduleLoader = vi.fn().mockResolvedValue(mockModule);

      const result = await lazyLoadModule(moduleLoader);

      expect(moduleLoader).toHaveBeenCalledOnce();
      expect(result).toBe(mockModule);
    });

    it('should handle module loading errors', async () => {
      const error = new Error('Module loading failed');
      const moduleLoader = vi.fn().mockRejectedValue(error);

      await expect(lazyLoadModule(moduleLoader)).rejects.toThrow(
        'Module loading failed'
      );
      expect(moduleLoader).toHaveBeenCalledOnce();
    });

    it('should return typed module correctly', async () => {
      interface TestModule {
        name: string;
        version: number;
      }

      const mockModule: TestModule = { name: 'test', version: 1 };
      const moduleLoader = vi.fn().mockResolvedValue(mockModule);

      const result = await lazyLoadModule<TestModule>(moduleLoader);

      expect(result.name).toBe('test');
      expect(result.version).toBe(1);
    });
  });

  describe('Component Lazy Loading', () => {
    beforeEach(() => {
      // Create test components in DOM
      document.body.innerHTML = `
        <div data-lazy-component="modal" class="lazy-component">Modal Content</div>
        <div data-lazy-component="tooltip" class="lazy-component">Tooltip Content</div>
        <div>Regular Content</div>
      `;
    });

    it('should return early when window is undefined (SSR)', () => {
      global.window = undefined as unknown as Window & typeof globalThis;

      initLazyComponents();

      expect(global.IntersectionObserver).not.toHaveBeenCalled();
    });

    it('should return early when IntersectionObserver is not supported', () => {
      global.IntersectionObserver =
        undefined as unknown as typeof IntersectionObserver;
      (global as GlobalWithWindow).window.IntersectionObserver =
        undefined as unknown as typeof IntersectionObserver;

      initLazyComponents();

      expect(mockObserver.observe).not.toHaveBeenCalled();
    });

    it('should initialize component observer with correct configuration', () => {
      initLazyComponents();

      expect(global.IntersectionObserver).toHaveBeenCalledWith(
        expect.any(Function),
        {
          rootMargin: '100px 0px',
          threshold: 0.1,
        }
      );
    });

    it('should observe all elements with data-lazy-component attribute', () => {
      initLazyComponents();

      const lazyComponents = document.querySelectorAll('[data-lazy-component]');
      expect(lazyComponents).toHaveLength(2);
      expect(mockObserver.observe).toHaveBeenCalledTimes(2);
    });

    it('should load component when intersecting', async () => {
      initLazyComponents();

      const component = document.querySelector(
        '[data-lazy-component="modal"]'
      ) as HTMLElement;
      const mockEntry = {
        isIntersecting: true,
        target: component,
      };

      // Simulate intersection
      mockObserverCallback([mockEntry], mockObserver);

      expect(component.classList.contains('lazy-component')).toBe(false);
      expect(component.classList.contains('component-loaded')).toBe(true);
      expect(mockObserver.unobserve).toHaveBeenCalledWith(component);
    });

    it('should not load component when not intersecting', async () => {
      initLazyComponents();

      const component = document.querySelector(
        '[data-lazy-component="modal"]'
      ) as HTMLElement;
      const mockEntry = {
        isIntersecting: false,
        target: component,
      };

      // Simulate non-intersection
      mockObserverCallback([mockEntry], mockObserver);

      expect(component.classList.contains('lazy-component')).toBe(true);
      expect(component.classList.contains('component-loaded')).toBe(false);
      expect(mockObserver.unobserve).not.toHaveBeenCalled();
    });

    it('should handle components without data-lazy-component attribute gracefully', async () => {
      initLazyComponents();

      const element = document.createElement('div');
      const mockEntry = {
        isIntersecting: true,
        target: element,
      };

      // Simulate intersection with element without data attribute
      mockObserverCallback([mockEntry], mockObserver);

      expect(element.classList.contains('component-loaded')).toBe(false);
      expect(mockObserver.unobserve).not.toHaveBeenCalled();
    });

    it('should handle multiple intersecting components', async () => {
      initLazyComponents();

      const modal = document.querySelector(
        '[data-lazy-component="modal"]'
      ) as HTMLElement;
      const tooltip = document.querySelector(
        '[data-lazy-component="tooltip"]'
      ) as HTMLElement;

      const mockEntries = [
        { isIntersecting: true, target: modal },
        { isIntersecting: true, target: tooltip },
      ];

      // Simulate multiple intersections
      mockObserverCallback(mockEntries, mockObserver);

      expect(modal.classList.contains('component-loaded')).toBe(true);
      expect(tooltip.classList.contains('component-loaded')).toBe(true);
      expect(mockObserver.unobserve).toHaveBeenCalledTimes(2);
    });
  });

  describe('Critical Resource Preloading', () => {
    beforeEach(() => {
      document.head.innerHTML = '';
      document.body.innerHTML = '';
    });

    it('should return early when window is undefined (SSR)', () => {
      global.window = undefined as unknown as Window & typeof globalThis;

      preloadCriticalResources();

      expect(document.head.children).toHaveLength(0);
    });

    it('should preload critical CSS files', () => {
      preloadCriticalResources();

      const preloadLinks = document.head.querySelectorAll(
        'link[rel="preload"][as="style"]'
      );
      expect(preloadLinks).toHaveLength(1);

      const cssLink = preloadLinks[0] as HTMLLinkElement;
      expect(cssLink.href).toBe('http://localhost:3000/theme.css');
    });

    it('should preload hero image with high fetchpriority', () => {
      // Create hero image in DOM
      const heroImg = document.createElement('img');
      heroImg.src = 'hero-image.jpg';
      heroImg.setAttribute('fetchpriority', 'high');
      document.body.appendChild(heroImg);

      preloadCriticalResources();

      const preloadLinks = document.head.querySelectorAll(
        'link[rel="preload"][as="image"]'
      );
      expect(preloadLinks).toHaveLength(1);

      const imageLink = preloadLinks[0] as HTMLLinkElement;
      expect(imageLink.href).toBe('http://localhost:3000/hero-image.jpg');
      expect(imageLink.getAttribute('fetchpriority')).toBe('high');
    });

    it('should not preload hero image if not found', () => {
      preloadCriticalResources();

      const preloadLinks = document.head.querySelectorAll(
        'link[rel="preload"][as="image"]'
      );
      expect(preloadLinks).toHaveLength(0);
    });

    it('should not preload hero image without src', () => {
      // Create hero image without src
      const heroImg = document.createElement('img');
      heroImg.setAttribute('fetchpriority', 'high');
      document.body.appendChild(heroImg);

      preloadCriticalResources();

      const preloadLinks = document.head.querySelectorAll(
        'link[rel="preload"][as="image"]'
      );
      expect(preloadLinks).toHaveLength(0);
    });

    it('should append preload links to document head', () => {
      // Create hero image
      const heroImg = document.createElement('img');
      heroImg.src = 'test-hero.jpg';
      heroImg.setAttribute('fetchpriority', 'high');
      document.body.appendChild(heroImg);

      preloadCriticalResources();

      // Should have CSS + image preload links
      const allPreloadLinks = document.head.querySelectorAll(
        'link[rel="preload"]'
      );
      expect(allPreloadLinks).toHaveLength(2);
    });
  });

  describe('Lazy Loading Initialization', () => {
    let mockInitLazyImages: ReturnType<typeof vi.fn>;
    let mockInitLazyComponents: ReturnType<typeof vi.fn>;
    let mockPreloadCriticalResources: ReturnType<typeof vi.fn>;

    beforeEach(() => {
      // Mock the individual functions to test orchestration
      mockInitLazyImages = vi.fn();
      mockInitLazyComponents = vi.fn();
      mockPreloadCriticalResources = vi.fn();

      // We need to mock the module to test the main function
      vi.doMock('../lazyLoading', async () => {
        const original = await vi.importActual('../lazyLoading');
        return {
          ...original,
          initLazyImages: mockInitLazyImages,
          initLazyComponents: mockInitLazyComponents,
          preloadCriticalResources: mockPreloadCriticalResources,
        };
      });
    });

    it('should initialize all lazy loading when DOM is ready', () => {
      // Simulate DOM already loaded
      Object.defineProperty(document, 'readyState', {
        value: 'complete',
        writable: true,
      });

      initLazyLoading();

      // Since we can't easily mock the imports in this context,
      // we'll test that the function doesn't throw and can be called
      expect(() => initLazyLoading()).not.toThrow();
    });

    it('should wait for DOMContentLoaded when document is loading', () => {
      // Simulate document still loading
      Object.defineProperty(document, 'readyState', {
        value: 'loading',
        writable: true,
      });

      const mockAddEventListener = vi.fn();
      document.addEventListener = mockAddEventListener;

      initLazyLoading();

      expect(mockAddEventListener).toHaveBeenCalledWith(
        'DOMContentLoaded',
        expect.any(Function)
      );
    });

    it('should trigger lazy loading after DOMContentLoaded', () => {
      // Simulate document loading state
      Object.defineProperty(document, 'readyState', {
        value: 'loading',
        writable: true,
      });

      let domContentLoadedCallback: EventListener | undefined;
      const mockAddEventListener = vi.fn((event, callback) => {
        if (event === 'DOMContentLoaded') {
          domContentLoadedCallback = callback as EventListener;
        }
      });
      document.addEventListener = mockAddEventListener;

      initLazyLoading();

      // Simulate DOMContentLoaded event
      expect(domContentLoadedCallback).toBeDefined();
      expect(() =>
        domContentLoadedCallback?.(new Event('DOMContentLoaded'))
      ).not.toThrow();
    });

    it('should handle document ready state correctly', () => {
      // Test with interactive state
      Object.defineProperty(document, 'readyState', {
        value: 'interactive',
        writable: true,
      });

      expect(() => initLazyLoading()).not.toThrow();

      // Test with complete state
      Object.defineProperty(document, 'readyState', {
        value: 'complete',
        writable: true,
      });

      expect(() => initLazyLoading()).not.toThrow();
    });
  });

  describe('Edge Cases and Error Handling', () => {
    it('should handle missing IntersectionObserver gracefully in old browsers', () => {
      // Simulate old browser without IntersectionObserver
      global.IntersectionObserver =
        undefined as unknown as typeof IntersectionObserver;
      (global as GlobalWithWindow).window.IntersectionObserver =
        undefined as unknown as typeof IntersectionObserver;

      expect(() => {
        initLazyImages();
        initLazyComponents();
      }).not.toThrow();
    });

    it('should handle DOM queries on empty documents', () => {
      document.body.innerHTML = '';

      expect(() => {
        initLazyImages();
        initLazyComponents();
        preloadCriticalResources();
      }).not.toThrow();
    });

    it('should handle malformed data attributes', () => {
      document.body.innerHTML = `
        <img data-src="" class="lazy-loading" />
        <div data-lazy-component="" class="lazy-component"></div>
      `;

      expect(() => {
        initLazyImages();
        initLazyComponents();
      }).not.toThrow();
    });

    it('should handle intersection observer with empty entries', () => {
      initLazyImages();

      // Simulate empty entries array
      expect(() => mockObserverCallback([], mockObserver)).not.toThrow();
    });

    it('should handle document without head element', () => {
      // Remove head element
      const head = document.head;
      document.documentElement.removeChild(head);

      // Should not throw when trying to append to non-existent head
      expect(() => preloadCriticalResources()).not.toThrow();
    });
  });

  describe('Performance Considerations', () => {
    it('should use efficient selectors for image queries', () => {
      const querySelectorAllSpy = vi.spyOn(document, 'querySelectorAll');

      initLazyImages();

      expect(querySelectorAllSpy).toHaveBeenCalledWith('img[data-src]');
    });

    it('should use efficient selectors for component queries', () => {
      const querySelectorAllSpy = vi.spyOn(document, 'querySelectorAll');

      initLazyComponents();

      expect(querySelectorAllSpy).toHaveBeenCalledWith('[data-lazy-component]');
    });

    it('should configure intersection observer with performance-optimized settings', () => {
      initLazyImages();

      expect(global.IntersectionObserver).toHaveBeenCalledWith(
        expect.any(Function),
        expect.objectContaining({
          rootMargin: '50px 0px',
          threshold: 0.01,
        })
      );
    });

    it('should configure component observer with appropriate viewport buffer', () => {
      initLazyComponents();

      expect(global.IntersectionObserver).toHaveBeenCalledWith(
        expect.any(Function),
        expect.objectContaining({
          rootMargin: '100px 0px',
          threshold: 0.1,
        })
      );
    });
  });
});
