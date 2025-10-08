/// <reference types="astro/client" />

// Environment variable types for import.meta.env
interface ImportMetaEnv {
  readonly PUBLIC_SENTRY_DSN?: string;
  readonly PUBLIC_GOOGLE_FORM_URL?: string;
  readonly PUBLIC_GOOGLE_VERIFICATION?: string;
  readonly SENTRY_RELEASE?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
