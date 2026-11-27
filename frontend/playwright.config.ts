import { defineConfig } from "@playwright/test";

/**
 * Uses the system Chromium (CHROMIUM_PATH, default /usr/bin/chromium) so no browser download is needed.
 * Runs against the production build served by `vite preview`.
 */
export default defineConfig({
  testDir: "e2e",
  outputDir: "test-results",
  timeout: 120_000,
  fullyParallel: false,
  workers: 1,
  reporter: [["list"]],
  use: {
    baseURL: "http://127.0.0.1:4173",
    launchOptions: { executablePath: process.env.CHROMIUM_PATH ?? "/usr/bin/chromium" },
  },
  webServer: {
    command: "npx vite preview",
    url: "http://127.0.0.1:4173/styleguide",
    reuseExistingServer: false,
    timeout: 60_000,
  },
});
