/**
 * Image Optimization Utilities
 *
 * Provides constants, types, and helper functions for optimizing
 * images throughout the site using Astro's native Image component.
 * Enhanced with advanced WebP/AVIF support and responsive sizing.
 *
 * @see https://docs.astro.build/en/guides/images/
 */

/**
 * Quality presets matching astro.config.mjs settings
 */
export const QUALITY_PRESETS = {
  low: 25, // Thumbnails, previews
  mid: 50, // General content images
  high: 80, // Hero images, important visuals
  max: 100, // Photography, detailed graphics
} as const;

export type QualityPreset = keyof typeof QUALITY_PRESETS;

/**
 * Responsive image widths for different breakpoints
 * Based on common device widths and Core Web Vitals optimization
 */
export const RESPONSIVE_WIDTHS = {
  mobile: [320, 480, 640],
  tablet: [768, 1024],
  desktop: [1280, 1536, 1920],
  all: [320, 480, 640, 768, 1024, 1280, 1536, 1920],
} as const;

/**
 * Supported image formats in order of preference
 * (Astro will serve the best supported format)
 */
export const IMAGE_FORMATS = ['avif', 'webp', 'jpeg'] as const;

/**
 * Loading strategies
 */
export const LOADING_STRATEGY = {
  eager: 'eager' as const, // Above-the-fold, hero images
  lazy: 'lazy' as const, // Below-the-fold, most images
} as const;

/**
 * Advanced image optimization presets
 */
export const IMAGE_PRESETS = {
  hero: {
    quality: 'high' as QualityPreset,
    loading: LOADING_STRATEGY.eager,
    widths: RESPONSIVE_WIDTHS.all,
    format: 'webp',
  },
  content: {
    quality: 'mid' as QualityPreset,
    loading: LOADING_STRATEGY.lazy,
    widths: RESPONSIVE_WIDTHS.all,
    format: 'webp',
  },
  thumbnail: {
    quality: 'low' as QualityPreset,
    loading: LOADING_STRATEGY.lazy,
    widths: RESPONSIVE_WIDTHS.mobile,
    format: 'webp',
  },
  logo: {
    quality: 'high' as QualityPreset,
    loading: LOADING_STRATEGY.lazy,
    widths: [200, 400, 600],
    format: 'webp',
  },
} as const;

export type ImagePreset = keyof typeof IMAGE_PRESETS;

/**
 * Get image optimization settings for a specific preset
 */
export function getImagePreset(preset: ImagePreset) {
  return IMAGE_PRESETS[preset];
}

/**
 * Calculate optimal image dimensions maintaining aspect ratio
 */
export function calculateDimensions(
  originalWidth: number,
  originalHeight: number,
  targetWidth: number
): { width: number; height: number } {
  const aspectRatio = originalHeight / originalWidth;
  return {
    width: targetWidth,
    height: Math.round(targetWidth * aspectRatio),
  };
}

/**
 * Generate srcset string for responsive images
 */
export function generateSrcset(widths: readonly number[]): string {
  return widths.map(w => `${w}w`).join(', ');
}

/**
 * Determine if an image should use eager loading
 * Based on position in the document
 */
export function shouldLoadEager(
  position: 'above-fold' | 'below-fold'
): boolean {
  return position === 'above-fold';
}

/**
 * Get optimal quality based on image type and use case
 */
export function getOptimalQuality(
  imageType: 'photo' | 'graphic' | 'logo' | 'icon'
): QualityPreset {
  switch (imageType) {
    case 'photo':
      return 'high';
    case 'graphic':
      return 'mid';
    case 'logo':
      return 'high';
    case 'icon':
      return 'low';
    default:
      return 'mid';
  }
}

/**
 * Image optimization checklist for manual verification
 */
export const OPTIMIZATION_CHECKLIST = {
  format: 'Images use modern formats (WebP/AVIF)',
  srcset: 'Responsive images have srcset attribute',
  lazyLoad: 'Below-fold images use loading="lazy"',
  dimensions: 'Images have explicit width and height',
  quality: 'Appropriate quality settings applied',
  alt: 'All images have descriptive alt text',
  performance: 'Lighthouse image optimization score > 90',
} as const;

/**
 * Performance metrics targets
 */
export const PERFORMANCE_TARGETS = {
  lighthouseScore: 90,
  maxImageSize: 200, // KB
  maxTotalImageSize: 1000, // KB per page
  cls: 0.1, // Cumulative Layout Shift
  lcp: 2.5, // Largest Contentful Paint (seconds)
} as const;

/**
 * Advanced intersection observer for lazy loading
 */
export function createLazyLoadObserver() {
  if (typeof window === 'undefined') return null;

  const observer = new IntersectionObserver(
    entries => {
      entries.forEach(entry => {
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
          observer.unobserve(img);
        }
      });
    },
    {
      rootMargin: '50px 0px',
      threshold: 0.01,
    }
  );

  return observer;
}

/**
 * Generate responsive image attributes for Astro Image component
 */
export function generateResponsiveAttributes(
  src: string,
  preset: ImagePreset,
  alt: string,
  dimensions?: { width: number; height: number }
) {
  const presetConfig = getImagePreset(preset);

  return {
    src,
    alt,
    format: presetConfig.format,
    quality: QUALITY_PRESETS[presetConfig.quality],
    loading: presetConfig.loading,
    widths: presetConfig.widths,
    sizes: generateSizes(presetConfig.widths),
    ...(dimensions && {
      width: dimensions.width,
      height: dimensions.height,
    }),
  };
}

/**
 * Generate sizes attribute for responsive images
 */
export function generateSizes(widths: readonly number[]): string {
  const breakpoints = [
    { width: 640, size: '100vw' },
    { width: 768, size: '50vw' },
    { width: 1024, size: '33vw' },
    { width: 1280, size: '25vw' },
  ];

  const sizes = breakpoints
    .filter(bp => widths.includes(bp.width))
    .map(bp => `(max-width: ${bp.width}px) ${bp.size}`)
    .join(', ');

  return sizes + ', 25vw';
}

/**
 * Validate image performance against budgets
 */
export function validateImagePerformance(
  imageSize: number,
  totalPageSize: number
): {
  valid: boolean;
  warnings: string[];
  errors: string[];
} {
  const warnings: string[] = [];
  const errors: string[] = [];

  if (imageSize > PERFORMANCE_TARGETS.maxImageSize * 1024) {
    errors.push(
      `Image size ${(imageSize / 1024).toFixed(1)}KB exceeds limit of ${PERFORMANCE_TARGETS.maxImageSize}KB`
    );
  }

  if (totalPageSize > PERFORMANCE_TARGETS.maxTotalImageSize * 1024) {
    warnings.push(
      `Total page image size ${(totalPageSize / 1024).toFixed(1)}KB exceeds budget of ${PERFORMANCE_TARGETS.maxTotalImageSize}KB`
    );
  }

  return {
    valid: errors.length === 0,
    warnings,
    errors,
  };
}

/**
 * Create optimized image component props
 * @param src - Image source (string path or Astro ImageMetadata object)
 * @param alt - Alt text for accessibility
 * @param preset - Image optimization preset to use
 * @param customOptions - Custom options to override preset defaults
 * @returns Optimized image props object
 */
export function createOptimizedImageProps(
  src: string | Record<string, unknown>,
  alt: string,
  preset: ImagePreset = 'content',
  customOptions?: Partial<{
    quality: QualityPreset;
    loading: 'eager' | 'lazy';
    format: 'avif' | 'webp' | 'jpeg';
    widths: number[];
    width?: number;
    height?: number;
  }>
): Record<string, unknown> {
  const baseConfig = getImagePreset(preset);
  const config = { ...baseConfig, ...customOptions };

  const props: Record<string, unknown> = {
    src,
    alt,
    format: config.format,
    quality: QUALITY_PRESETS[config.quality],
    loading: config.loading,
    widths: config.widths,
    sizes: generateSizes(config.widths),
  };

  // Add optional dimensions
  if (customOptions?.width) props.width = customOptions.width;
  if (customOptions?.height) props.height = customOptions.height;

  return props;
}
