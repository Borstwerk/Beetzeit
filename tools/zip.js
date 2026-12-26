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
  ['Schrift Figtree', 'node_modules/@fontsource/figtree/LICENSE'],
  ['Schrift Gabarito', 'node_modules/@fontsource/gabarito/LICENSE'],
];
const DATA_SOURCES = `Daten
=====

Die Termine je Ort sind aus Beobachtungen des Deutschen Wetterdienstes berechnet (https://opendata.dwd.de/), die
Ortsnamen stammen von GeoNames (https://www.geonames.org/) und sind gekürzt. Schaltest du die Wetterwarnung ein, kommt
die Vorhersage von Open-Meteo (https://open-meteo.com/).
Alles unter CC BY 4.0: https://creativecommons.org/licenses/by/4.0/deed.de`;

async function main() {
  const licenses = await Promise.all(
    LICENSES.map(async ([name, path]) => `${name}\n${'='.repeat(name.length)}\n\n${await readText(path)}`),
  );
  const archive = zipSync({
    Beetzeit: {
      'Beetzeit.html': strToU8(await readText('dist/Beetzeit.html')),
      'Anleitung.txt': strToU8(forNotepad(await readText('tools/zip/Anleitung.txt'))),
      'Lizenzen.txt': strToU8(forNotepad([...licenses, DATA_SOURCES].join('\n\n'))),
      'Handy.cmd': strToU8(withWindowsLines(await readText('tools/zip/Handy.cmd'))),
      Technik: { 'handy.ps1': strToU8(forNotepad(await readText('tools/zip/handy.ps1'))) },
    },
  });
  await writeFile(new URL(OUTPUT, ROOT), archive);
  console.log(`${OUTPUT}: ${(archive.length / 1_000_000).toFixed(1)} MB`);
}

function readText(path) {
  return readFile(new URL(path, ROOT), 'utf8');
}

/** Mit Kennung und Windows-Zeilenenden zeigt jeder Editor Umlaute und Absätze richtig. PowerShell braucht sie auch. */
function forNotepad(text) {
  return `\uFEFF${withWindowsLines(text)}`;
}

/** An der Kennung würde die Eingabeaufforderung scheitern. */
function withWindowsLines(text) {
  return text.replaceAll(/\r?\n/g, '\r\n');
}

await main();
