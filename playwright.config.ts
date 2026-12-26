import { defineConfig } from '@playwright/test';

/** Läuft gegen die gebaute Datei, so wie Nutzer sie per Doppelklick öffnen. Einen Server gibt es nicht. */
export default defineConfig({
  testDir: 'tests/browser',
  fullyParallel: true,
  reporter: 'list',
  timeout: 20_000,
  use: {
    locale: 'de-DE',
    timezoneId: 'Europe/Berlin',
    actionTimeout: 5_000,
    // Ohne Kamerafahrten und Auffächern steht nach jedem Klick sofort das Ergebnis da.
    contextOptions: { reducedMotion: 'reduce' },
  },
  projects: [
    { name: 'groß', use: { viewport: { width: 1366, height: 800 } }, testIgnore: '**/narrow.spec.ts' },
    { name: 'handy', use: { viewport: { width: 375, height: 740 }, hasTouch: true, isMobile: true } },
  ],
});
