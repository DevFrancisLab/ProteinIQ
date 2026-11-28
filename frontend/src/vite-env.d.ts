/// <reference types="vite/client" />

interface ImportMetaEnv {
  /** Public API origin for production builds, e.g. https://proteiniq-api.onrender.com. Not a secret. */
  readonly VITE_API_BASE_URL?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
