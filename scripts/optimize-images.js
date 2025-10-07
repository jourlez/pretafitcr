#!/usr/bin/env node

/**
 * Advanced Image Optimization Pipeline
 *
 * This script processes images during build time to:
 * - Convert to modern formats (WebP/AVIF)
 * - Generate responsive variants
 * - Compress with optimal settings
 * - Create performance-optimized outputs
 */

import { fileURLToPath } from 'node:url';
import { dirname, join, parse, relative } from 'node:path';
import { readdir, stat, mkdir, copyFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import sharp from 'sharp';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);
const rootDir = join(__dirname, '..');
const assetsDir = join(rootDir, 'src/assets/images');
const publicOutputDir = join(rootDir, 'public/optimized');

// Performance budgets and quality settings
const PERFORMANCE_CONFIG = {
  maxFileSizeKB: 150,
  maxTotalSizeKB: 5000, // Realistic for responsive variants
  quality: {
    avif: 60, // Lower for better compression
    webp: 75, // Balanced quality/size
    jpeg: 80,
    png: 85,
  },
  // Max dimensions before creating variants (compress source first!)
  maxDimensions: {
    logo: 400, // Logos should be small
    photo: 1600, // Photos max 1600px wide (retina friendly)
  },
  responsive: {
    mobile: [480], // Reduced variants
    tablet: [768],
    desktop: [1024, 1280, 1600],
  },
};

// File size tracking
let totalOptimizedSize = 0;
let totalOriginalSize = 0;

/**
 * Get file size in KB
 */
async function getFileSizeKB(filePath) {
  try {
    const stats = await stat(filePath);
    return Math.round(stats.size / 1024);
  } catch {
    return 0;
  }
}

/**
 * Process a single image file
 */
async function processImage(inputPath, outputDir, filename) {
  const inputSizeKB = await getFileSizeKB(inputPath);
  totalOriginalSize += inputSizeKB;

  const { name, ext } = parse(filename);

  try {
    console.log(`Processing: ${filename}`);

    // Get image metadata
    const image = sharp(inputPath);
    const metadata = await image.metadata();
    let { width } = metadata;
    const { height } = metadata;

    // Detect if this is a logo (by filename) or photo
    const isLogo = name.toLowerCase().includes('logo');
    const maxDimension = isLogo
      ? PERFORMANCE_CONFIG.maxDimensions.logo
      : PERFORMANCE_CONFIG.maxDimensions.photo;

    // STEP 1: Resize source if needed (compress first!)
    let processedImage = image;
    if (width > maxDimension) {
      console.log(
        `  📏 Resizing from ${width}px to ${maxDimension}px (${isLogo ? 'logo' : 'photo'})`
      );
      processedImage = image.resize(maxDimension, null, {
        withoutEnlargement: true,
        fit: 'inside',
      });
      width = maxDimension; // Update width for variant calculations
    }

    // STEP 2: Generate responsive variants (only for photos, not logos)
    let variantCount = 0;
    if (!isLogo && width > 800) {
      // Only create responsive variants for large photos
      const responsiveWidths = [
        ...PERFORMANCE_CONFIG.responsive.mobile,
        ...PERFORMANCE_CONFIG.responsive.tablet,
        ...PERFORMANCE_CONFIG.responsive.desktop,
      ].filter(w => w < width); // Only smaller variants

      for (const targetWidth of responsiveWidths) {
        const outputPath = join(outputDir, `${name}-${targetWidth}w.webp`);

        await processedImage
          .clone()
          .resize(targetWidth, null, { withoutEnlargement: true })
          .webp({ quality: PERFORMANCE_CONFIG.quality.webp })
          .toFile(outputPath);

        const outputSizeKB = await getFileSizeKB(outputPath);
        totalOptimizedSize += outputSizeKB;
        variantCount++;
      }
    }

    // STEP 3: Smart quality adjustment for large images
    const targetSizeKB = isLogo ? 30 : 200; // Logos 30KB, photos 200KB max
    let avifQuality = PERFORMANCE_CONFIG.quality.avif;
    let webpQuality = PERFORMANCE_CONFIG.quality.webp;

    // If source is large, use more aggressive compression
    if (inputSizeKB > 300) {
      avifQuality = isLogo ? 50 : 55;
      webpQuality = isLogo ? 65 : 70;
      console.log(`  🔧 Using aggressive compression for large image`);
    }

    // STEP 4: Generate AVIF version (compressed, original size)
    const avifPath = join(outputDir, `${name}.avif`);
    await processedImage
      .clone()
      .avif({ quality: avifQuality, effort: 4 })
      .toFile(avifPath);

    const avifSizeKB = await getFileSizeKB(avifPath);
    totalOptimizedSize += avifSizeKB;

    // STEP 5: Generate WebP version (compressed, original size)
    const optimizedPath = join(outputDir, `${name}.webp`);
    await processedImage
      .clone()
      .webp({ quality: webpQuality })
      .toFile(optimizedPath);

    const optimizedSizeKB = await getFileSizeKB(optimizedPath);
    totalOptimizedSize += optimizedSizeKB;

    const totalVariants = variantCount + 2;
    const savings = Math.round(
      ((inputSizeKB - optimizedSizeKB) / inputSizeKB) * 100
    );
    console.log(
      `  ✓ Generated ${totalVariants} variants (${inputSizeKB}KB → ${optimizedSizeKB}KB, ${savings}% saved)`
    );
  } catch (error) {
    console.error(`Error processing ${filename}:`, error.message);
  }
}

/**
 * Process all images in a directory
 */
async function processDirectory(inputDir, outputDir) {
  try {
    // Ensure output directory exists
    if (!existsSync(outputDir)) {
      await mkdir(outputDir, { recursive: true });
    }

    const files = await readdir(inputDir);
    const imageFiles = files.filter(file =>
      /\.(jpg|jpeg|png|webp|avif)$/i.test(file)
    );

    console.log(`Found ${imageFiles.length} images to process...`);

    for (const file of imageFiles) {
      const inputPath = join(inputDir, file);
      const fileStat = await stat(inputPath);

      if (fileStat.isFile()) {
        await processImage(inputPath, outputDir, file);
      }
    }
  } catch (error) {
    console.error('Error processing directory:', error.message);
  }
}

/**
 * Generate performance report
 */
function generateReport() {
  const savingsKB = totalOriginalSize - totalOptimizedSize;
  const savingsPercent =
    totalOriginalSize > 0
      ? Math.round((savingsKB / totalOriginalSize) * 100)
      : 0;

  const report = {
    timestamp: new Date().toISOString(),
    summary: {
      originalSize: `${totalOriginalSize} KB`,
      optimizedSize: `${totalOptimizedSize} KB`,
      savings: `${savingsKB} KB (${savingsPercent}%)`,
    },
    budgetCheck: {
      maxFileSizeKB: PERFORMANCE_CONFIG.maxFileSizeKB,
      maxTotalSizeKB: PERFORMANCE_CONFIG.maxTotalSizeKB,
      withinBudget: totalOptimizedSize <= PERFORMANCE_CONFIG.maxTotalSizeKB,
    },
    qualitySettings: PERFORMANCE_CONFIG.quality,
  };

  console.log('\n🎯 Image Optimization Report');
  console.log('=============================');
  console.log(`Original size: ${report.summary.originalSize}`);
  console.log(`Optimized size: ${report.summary.optimizedSize}`);
  console.log(`Savings: ${report.summary.savings}`);
  console.log(
    `Budget status: ${report.budgetCheck.withinBudget ? '✅ Within budget' : '❌ Over budget'}`
  );

  if (!report.budgetCheck.withinBudget) {
    console.log(
      `⚠️  Total size (${totalOptimizedSize} KB) exceeds budget (${PERFORMANCE_CONFIG.maxTotalSizeKB} KB)`
    );
  }

  console.log('\n📊 Performance Benefits:');
  console.log('• Faster page loads');
  console.log('• Reduced bandwidth usage');
  console.log('• Better Core Web Vitals scores');
  console.log('• Improved user experience');

  return report;
}

/**
 * Main execution
 */
async function main() {
  console.log('🚀 Starting advanced image optimization...\n');

  try {
    // Process images from assets directory
    await processDirectory(assetsDir, publicOutputDir);

    // Generate and save report
    const report = generateReport();

    // Save report to file for build analysis
    const reportPath = join(rootDir, 'image-optimization-report.json');
    await import('node:fs/promises').then(fs =>
      fs.writeFile(reportPath, JSON.stringify(report, null, 2))
    );

    console.log(`\n📄 Report saved to: ${relative(rootDir, reportPath)}`);
  } catch (error) {
    console.error('❌ Optimization failed:', error.message);
    process.exit(1);
  }
}

// Run if called directly
if (import.meta.url === `file://${process.argv[1]}`) {
  main();
}
