import { defineConfig, envField } from 'astro/config';
import sitemap from '@astrojs/sitemap';
import sentry from '@sentry/astro';
import { visualizer } from 'rollup-plugin-visualizer';

// Environment validation for production builds
function validateProductionEnv() {
  const isProduction = process.env.NODE_ENV === 'production';

  if (!isProduction) {
    console.log('⚠️  Development mode: Skipping environment validation');
    return;
  }

  // Optional integrations - warn if missing but don't block builds
  const optionalVars = {
    PUBLIC_SENTRY_DSN: 'Error tracking and performance monitoring',
    PUBLIC_GOOGLE_FORM_URL: 'Contact form submissions',
  };

  const missingOptional = Object.entries(optionalVars).filter(
    ([varName]) =>
      !process.env[varName] || process.env[varName].includes('your_')
  );

  if (missingOptional.length > 0) {
    console.warn(
      '\n⚠️  Optional integrations not configured (site will work without them):\n'
    );
    missingOptional.forEach(([varName, description]) => {
      console.warn(`  • ${varName} - ${description}`);
    });
    console.warn('\nTo enable these features, set variables in:');
    console.warn('  • .env.production (for local production builds)');
    console.warn('  • GitHub Secrets (for CI/CD)');
    console.warn(
      '  • Vercel/Netlify Environment Variables (for deployment platforms)'
    );
    console.warn('\nSee .env.production.example for template\n');
  } else {
    console.log('✅ All optional integrations configured');
  }
}

// Run validation before config export
validateProductionEnv();

// GitHub Pages (project page) deployment via Actions workflow
// - site: full canonical URL (owner/repo)
// - base: repository name (sub-path served at https://<owner>.github.io/<repo>/)
// - output: static (default for Astro when building static content)
// - outDir: use Astro default "dist" so the Actions workflow can upload ./dist
// NOTE: If you change the repository name, update both `site` and `base`.
export default defineConfig({
  site: 'https://pretafitcr.com',
  base: '/',
  output: 'static',
  // Explicitly disable server-side adapters for GitHub Pages deployment
  // Re-enable when migrating to Netlify/Vercel
  adapter: undefined,
  experimental: {
    // Astro 6.0 preview: fixes type coercion in import.meta.env
    staticImportMetaEnv: true,
  },
  // Environment variable schema with type-safe validation
  env: {
    schema: {
      // Client-side public variables (accessible via astro:env/client)
      PUBLIC_GOOGLE_VERIFICATION: envField.string({
        context: 'client',
        access: 'public',
        optional: true,
        default: '',
      }),
      PUBLIC_BING_VERIFICATION: envField.string({
        context: 'client',
        access: 'public',
        optional: true,
        default: '',
      }),
      PUBLIC_GOOGLE_FORM_URL: envField.string({
        context: 'client',
        access: 'public',
        optional: true,
        default: '',
      }),
      PUBLIC_SENTRY_DSN: envField.string({
        context: 'client',
        access: 'public',
        optional: true,
        default: '',
      }),

      // Server-side public variables (accessible via astro:env/server)
      SENTRY_RELEASE: envField.string({
        context: 'server',
        access: 'public',
        optional: true,
        default: `pretafit-${new Date().toISOString()}`,
      }),
      ENVIRONMENT: envField.string({
        context: 'server',
        access: 'public',
        optional: true,
        default: 'development',
      }),

      // Server-side secret variables (accessible via astro:env/server)
      ALERT_EMAIL: envField.string({
        context: 'server',
        access: 'secret',
        optional: true,
      }),
      SLACK_WEBHOOK_URL: envField.string({
        context: 'server',
        access: 'secret',
        optional: true,
      }),
      ALERT_PHONE: envField.string({
        context: 'server',
        access: 'secret',
        optional: true,
      }),
      SENTRY_DSN: envField.string({
        context: 'server',
        access: 'secret',
        optional: true,
      }),
      SENTRY_AUTH_TOKEN: envField.string({
        context: 'server',
        access: 'secret',
        optional: true,
      }),
    },
    validateSecrets: true,
  },
  integrations: [
    sitemap({
      changefreq: 'weekly',
      priority: 0.7,
      lastmod: new Date(),
    }),
    sentry({
      sourcemaps: {
        include: ['./dist'],
        ignore: ['node_modules'],
        urlPrefix: '~/',
        rewrite: false,
      },
    }),
  ],
  build: {
    format: 'directory',
    assets: 'astro',
    sourcemap: true,
  },
  image: {
    service: {
      entrypoint: 'astro/assets/services/sharp',
    },
    domains: ['pretafitcr.com'],
    formats: ['webp', 'avif', 'jpeg'],
    quality: {
      low: 25,
      mid: 50,
      high: 80,
      max: 100,
    },
  },
  vite: {
    build: {
      sourcemap: true,
      cssCodeSplit: true,
      cssMinify: true,
      minify: 'esbuild',
      rollupOptions: {
        output: {
          sourcemapExcludeSources: false,
          assetFileNames: 'assets/[name]-[hash][extname]',
          chunkFileNames: 'chunks/[name]-[hash].js',
          entryFileNames: 'entry/[name]-[hash].js',
          manualChunks(id) {
            if (id.includes('node_modules')) {
              if (id.includes('web-vitals')) return 'vendor-webvitals';
              if (id.includes('pino')) return 'vendor-pino';
              if (id.includes('@sentry') || id.includes('sentry'))
                return 'vendor-sentry';
              return 'vendor-common';
            }
          },
        },
      },
    },
    plugins: [
      visualizer({
        filename: 'bundle-analyzer.html',
        open: false,
        gzipSize: true,
        brotliSize: true,
        template: 'treemap',
      }),
    ],
    optimizeDeps: {
      include: ['web-vitals', 'pino'],
      exclude: [],
    },
  },
});
