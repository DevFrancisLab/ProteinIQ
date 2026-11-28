import { defineConfig } from "@playwright/test";

/**
 * Uses the system Chromium (CHROMIUM_PATH, default /usr/bin/chromium) so no browser download is needed.
 * Frontend: production build served by `vite preview`, proxying /api to an E2E Django server.
 * Backend: Django on :8001 against the separate proteiniq_e2e database (never the dev database).
 */
/** Set E2E_BASE_URL to test an already-running deployment (e.g. local gunicorn or the live demo); no servers are started. */
const EXTERNAL = process.env.E2E_BASE_URL;
// Automated tests create records, so they may only target local servers, never the public demo.
if (EXTERNAL && !/^https?:\/\/(127\.0\.0\.1|localhost)(:\d+)?\/?$/.test(EXTERNAL)) {
  throw new Error(`E2E_BASE_URL must be a local server, got ${EXTERNAL}. Never run automated tests against production.`);
}
const E2E_DB = process.env.E2E_DATABASE_URL ?? "postgres://kali@localhost:5433/proteiniq_e2e";

export default defineConfig({
  testDir: "e2e",
  outputDir: "test-results",
  timeout: 120_000,
  fullyParallel: false,
  workers: 1,
  reporter: [["list"]],
  use: {
    baseURL: EXTERNAL ?? "http://127.0.0.1:4173",
    launchOptions: { executablePath: process.env.CHROMIUM_PATH ?? "/usr/bin/chromium" },
  },
  webServer: EXTERNAL ? undefined : [
    {
      command: "../backend/.venv/bin/python ../backend/manage.py runserver 127.0.0.1:8001 --noreload",
      url: "http://127.0.0.1:8001/api/v1/health/",
      env: { DATABASE_URL: E2E_DB, DJANGO_DEBUG: "true" },
      reuseExistingServer: false,
      timeout: 60_000,
    },
    {
      command: "npx vite preview",
      url: "http://127.0.0.1:4173/styleguide",
      env: { API_PROXY_TARGET: "http://127.0.0.1:8001" },
      reuseExistingServer: false,
      timeout: 60_000,
    },
  ],
});
