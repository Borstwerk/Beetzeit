import { defineConfig } from 'vitest/config';
import { singleFile } from './tools/singleFile.ts';

export default defineConfig({
  base: './',
  plugins: [singleFile('Beetzeit.html')],
  build: {
    target: 'es2023',
    // Alles landet in einer Datei, siehe tools/singleFile.ts. Größer als bei einer Webseite darf sie sein.
    assetsInlineLimit: (path) => !path.endsWith('.svg'),
    chunkSizeWarningLimit: 3000,
    modulePreload: false,
    rolldownOptions: { output: { codeSplitting: false } },
  },
  // Die Tests teilen keinen Zustand, eine eigene Umgebung je Datei kostet nur Zeit.
  test: { include: ['tests/**/*.test.ts'], pool: 'threads', isolate: false },
});
