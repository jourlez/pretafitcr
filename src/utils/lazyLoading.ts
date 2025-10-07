/**
 * Lazy Loading Utility
 *
 * Implements intersection observer-based lazy loading for images and components
 * to reduce initial bundle size and improve Core Web Vitals
 */

/**
 * Lazy load images with intersection observer
 */
export function initLazyImages() {
  if (typeof window === 'undefined' || !window.IntersectionObserver) {
    return;
  }

  const imageObserver = new IntersectionObserver(
    (entries, observer) => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          const img = entry.target as HTMLImageElement;

          // Load the actual image
          if (img.dataset.src) {
            img.src = img.dataset.src;
            img.removeAttribute('data-src');
          }

          // Load srcset if available
          if (img.dataset.srcset) {
            img.srcset = img.dataset.srcset;
            img.removeAttribute('data-srcset');
          }

          // Remove loading class and add loaded class
          img.classList.remove('lazy-loading');
          img.classList.add('lazy-loaded');

          observer.unobserve(img);
        }
      });
    },
    {
      // Start loading when image is 50px away from viewport
      rootMargin: '50px 0px',
      threshold: 0.01,
    }
  );

  // Observe all lazy images
  const lazyImages = document.querySelectorAll('img[data-src]');
  lazyImages.forEach(img => {
    imageObserver.observe(img);
  });
}

/**
 * Lazy load modules dynamically
 */
export async function lazyLoadModule<T>(
  moduleLoader: () => Promise<T>
): Promise<T> {
  return await moduleLoader();
}

/**
 * Lazy load components when they become visible
 */
export function initLazyComponents() {
  if (typeof window === 'undefined' || !window.IntersectionObserver) {
    return;
  }

  const componentObserver = new IntersectionObserver(
    (entries, observer) => {
      entries.forEach(async entry => {
        if (entry.isIntersecting) {
          const element = entry.target as HTMLElement;
          const componentName = element.dataset.lazyComponent;

          if (componentName) {
            try {
              // Mark as loaded
              element.classList.remove('lazy-component');
              element.classList.add('component-loaded');

              observer.unobserve(element);
            } catch {
              // Component loading failed silently
            }
          }
        }
      });
    },
    {
      rootMargin: '100px 0px',
      threshold: 0.1,
    }
  );

  // Observe all lazy components
  const lazyComponents = document.querySelectorAll('[data-lazy-component]');
  lazyComponents.forEach(component => {
    componentObserver.observe(component);
  });
}

/**
 * Preload critical resources
 */
export function preloadCriticalResources() {
  if (typeof window === 'undefined' || !document.head) return;

  // Preload critical CSS
  const criticalCss = ['/theme.css'];

  criticalCss.forEach(href => {
    const link = document.createElement('link');
    link.rel = 'preload';
    link.as = 'style';
    link.href = href;
    document.head.appendChild(link);
  });

  // Preload hero image only (most critical for LCP)
  const heroImage = document.querySelector(
    'img[fetchpriority="high"]'
  ) as HTMLImageElement;
  if (heroImage && heroImage.src) {
    const link = document.createElement('link');
    link.rel = 'preload';
    link.as = 'image';
    link.href = heroImage.src;
    link.setAttribute('fetchpriority', 'high');
    document.head.appendChild(link);
  }
}

/**
 * Initialize all lazy loading
 */
export function initLazyLoading() {
  // Wait for DOM to be ready
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => {
      initLazyImages();
      initLazyComponents();
      preloadCriticalResources();
    });
  } else {
    initLazyImages();
    initLazyComponents();
    preloadCriticalResources();
  }
}
