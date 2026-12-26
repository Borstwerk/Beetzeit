import { defineConfig } from '@playwright/test';
import config from './playwright.config';

const LARGE = { viewport: { width: 1366, height: 800 } };
const PHONE = { viewport: { width: 375, height: 740 }, hasTouch: true, isMobile: true };

/** Dieselben Tests in Firefox und in WebKit, der Technik hinter Safari. Läuft auf GitHub, hier reicht meist Chromium. */
export default defineConfig({
  ...config,
  // Ohne Grafikkarte zeichnen beide deutlich langsamer.
  timeout: 60_000,
  use: { ...config.use, actionTimeout: 15_000 },
  expect: { timeout: 15_000 },
  projects: [
    { name: 'firefox', use: { browserName: 'firefox', ...LARGE }, testIgnore: '**/narrow.spec.ts' },
    { name: 'webkit', use: { browserName: 'webkit', ...LARGE }, testIgnore: '**/narrow.spec.ts' },
    { name: 'webkit-handy', use: { browserName: 'webkit', ...PHONE } },
  ],
});
