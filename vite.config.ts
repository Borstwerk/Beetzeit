import { defineConfig } from 'vitest/config';

export default defineConfig({
  // Relative Pfade: Die fertige Seite läuft in jedem Unterordner, auch auf GitHub Pages.
  base: './',
  build: { target: 'es2023', chunkSizeWarningLimit: 700 },
  test: { include: ['tests/**/*.test.ts'] },
});
