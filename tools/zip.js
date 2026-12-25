/**
 * Packt Beetzeit zum Weitergeben: entpacken, Beetzeit.html doppelklicken, fertig.
 *
 * Aufruf: npm run zip (baut die Seite vorher)
 */
import { readFile, writeFile } from 'node:fs/promises';
// three.js bringt diese Packbibliothek schon mit.
import { strToU8, zipSync } from 'three/addons/libs/fflate.module.js';

const ROOT = new URL('../', import.meta.url);
const OUTPUT = 'dist/Beetzeit.zip';

/** Die Lizenzen verlangen, dass ihr Text mitgeht. */
const LICENSES = [
  ['Beetzeit', 'LICENSE'],
  ['three.js', 'node_modules/three/LICENSE'],
  ['Schrift Barlow', 'node_modules/@fontsource/barlow/LICENSE'],
  ['Schrift Barlow Semi Condensed', 'node_modules/@fontsource/barlow-semi-condensed/LICENSE'],
];

async function main() {
  const licenses = await Promise.all(
    LICENSES.map(async ([name, path]) => `${name}\n${'='.repeat(name.length)}\n\n${await readText(path)}`),
  );
  const archive = zipSync({
    Beetzeit: {
      'Beetzeit.html': strToU8(await readText('dist/Beetzeit.html')),
      'Anleitung.txt': strToU8(forNotepad(await readText('tools/zip/Anleitung.txt'))),
      'Lizenzen.txt': strToU8(forNotepad(licenses.join('\n\n'))),
    },
  });
  await writeFile(new URL(OUTPUT, ROOT), archive);
  console.log(`${OUTPUT}: ${(archive.length / 1_000_000).toFixed(1)} MB`);
}

function readText(path) {
  return readFile(new URL(path, ROOT), 'utf8');
}

/** Mit Kennung und Windows-Zeilenenden zeigt jeder Editor Umlaute und Absätze richtig. */
function forNotepad(text) {
  return `\uFEFF${text.replaceAll(/\r?\n/g, '\r\n')}`;
}

await main();
