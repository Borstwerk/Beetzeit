import { defineConfig } from 'vitest/config';

export default defineConfig({
  // Relative Pfade: Die fertige Seite läuft in jedem Unterordner, auch auf GitHub Pages.
  base: './',
  build: { target: 'es2023', chunkSizeWarningLimit: 700 },
  // Die Tests teilen keinen Zustand, eine eigene Umgebung je Datei kostet nur Zeit.
  test: { include: ['tests/**/*.test.ts'], pool: 'threads', isolate: false },
});
