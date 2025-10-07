#!/usr/bin/env node

/**
 * Compress Source Images in src/assets/images
 *
 * This script compresses the original source images to reduce bundle size:
 * - All images (PNG, JPEG, JPG): convert to WebP format
 * - Logos: resize to 400px max, 85% quality
 * - Photos: resize to 1600px max, 80% quality
 */

import { fileURLToPath } from 'node:url';
import { dirname, join, parse } from 'node:path';
import { readdir, unlink } from 'node:fs/promises';
import sharp from 'sharp';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);
const rootDir = join(__dirname, '..');
const assetsDir = join(rootDir, 'src/assets/images');

async function compressImage(filePath, filename) {
  const { name, ext } = parse(filename);
  const isLogo = name.toLowerCase().includes('logo');
  const isPNG = ext.toLowerCase() === '.png';
  const isJPEG = ['.jpg', '.jpeg'].includes(ext.toLowerCase());

  if (!isPNG && !isJPEG) return; // Skip non-image files

  console.log(`Processing: ${filename}`);

  try {
    const image = sharp(filePath);
    const metadata = await image.metadata();

    // Determine max dimensions and quality based on image type
    const maxDimension = isLogo ? 400 : 1600;
    const quality = isLogo ? 85 : 80;

    // Output path with .webp extension
    const outputPath = join(assetsDir, `${name}.webp`);

    // Convert all images to WebP
    await image
      .resize(maxDimension, null, {
        fit: 'inside',
        withoutEnlargement: true,
      })
      .webp({ quality })
      .toFile(outputPath);

    console.log(
      `  ✓ Converted ${filename} to WebP (${maxDimension}px max, ${quality}% quality)`
    );

    // Delete original file if it's not already WebP
    if (ext.toLowerCase() !== '.webp') {
      await unlink(filePath);
      console.log(`  ✓ Removed original ${filename}`);
    }
  } catch (error) {
    console.error(`  ✗ Error processing ${filename}:`, error.message);
  }
}

async function main() {
  console.log('🚀 Compressing source images in src/assets/images...\n');

  const files = await readdir(assetsDir);
  const imageFiles = files.filter(f => /\.(jpg|jpeg|png)$/i.test(f));

  console.log(`Found ${imageFiles.length} images to compress\n`);

  for (const file of imageFiles) {
    await compressImage(join(assetsDir, file), file);
  }

  console.log('\n✅ Source image compression complete!');
}

main().catch(console.error);
