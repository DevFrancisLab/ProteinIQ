/// <reference types="vitest/config" />
import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

// Dev and preview proxy /api to Django, so the browser sees one origin (no CORS locally).
// API_PROXY_TARGET lets the E2E run point at a separate backend (proteiniq_e2e database).
const apiProxy = { "/api": { target: process.env.API_PROXY_TARGET ?? "http://127.0.0.1:8000", changeOrigin: false } };

export default defineConfig({
  plugins: [react(), tailwindcss()],
  // cors: false — Vite's CORS middleware otherwise answers OPTIONS itself (empty 204) before the proxy,
  // which hides DRF's OPTIONS field metadata. Same-origin via the proxy, so CORS isn't needed here.
  server: { host: "127.0.0.1", port: 5173, strictPort: true, cors: false, proxy: apiProxy },
  preview: { host: "127.0.0.1", port: 4173, strictPort: true, cors: false, proxy: apiProxy },
  test: {
    environment: "jsdom",
    globals: true,
    setupFiles: ["./src/test/setup.ts"],
    include: ["src/**/*.test.{ts,tsx}"],
    css: false,
    // Full-page render tests take 4–8 s in jsdom on the 2-core dev machine; the default 5 s is too tight.
    testTimeout: 30_000,
  },
});
