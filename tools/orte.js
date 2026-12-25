/**
 * Ordnet jedem Ort in Deutschland den Beobachtungsort zu, dessen Natur am besten passt, und schreibt das Ergebnis
 * nach src/data/towns.json. Die Beobachtungsorte stammen aus src/data/places.json, deshalb läuft erst
 * tools/naturuhr.js und dann dieses Programm.
 *
 * Aufruf: npm run orte (lädt etwa 8 MB von GeoNames)
 */
import { readFile, writeFile } from 'node:fs/promises';
import { inflateRawSync } from 'node:zlib';

const ARCHIVE = 'https://download.geonames.org/export/dump/DE.zip';
const PLACES = new URL('../src/data/places.json', import.meta.url);
const OUTPUT = new URL('../src/data/towns.json', import.meta.url);

/** Verlassene, zerstörte und frühere Orte sowie historische Hauptstädte. */
const FORMER_TOWNS = new Set(['PPLQ', 'PPLW', 'PPLH', 'PPLCH']);
const DISTRICT = 'ADM3';
const MUNICIPALITY = 'ADM4';

/** Im Verzeichnis stehen einzelne Namen nicht auf Deutsch. */
const GERMAN_NAMES = new Map([
  ['Munich', 'München'],
  ['Nuremberg', 'Nürnberg'],
  ['Ibbenbueren', 'Ibbenbüren'],
  ['Wokrejs Sprjewja-Nysa', 'Landkreis Spree-Neiße'],
]);

/** Ein Meter Höhenunterschied zählt wie so viele Kilometer Entfernung. Damit passt die Apfelblüte meist auf einen Tag genau. */
const KM_PER_METRE_OF_HEIGHT = 0.1;
const KM_PER_DEGREE = 111.3;
/** Fehlt die Höhe, steht im Verzeichnis -9999. */
const LOWEST_HEIGHT = -10;

async function main() {
  const { places } = JSON.parse(await readFile(PLACES, 'utf8'));
  const features = await loadFeatures();
  const districts = new Map(
    features.filter(({ kind }) => kind === DISTRICT).map(({ districtCode, name }) => [districtCode, name]),
  );
  const towns = uniqueTowns(withDistrict(features.filter(isTown), districts)).map((town) => ({
    ...town,
    station: bestStation(town, places).name,
  }));
  await writeTowns(towns);
  console.log(`${towns.length} Orte geschrieben.`);
}

async function loadFeatures() {
  const response = await fetch(ARCHIVE);
  if (!response.ok) throw new Error(`${ARCHIVE}: ${response.status}`);
  const text = unzip(Buffer.from(await response.arrayBuffer()), 'DE.txt').toString('utf8');
  return text.trimEnd().split('\n').map(readFeature);
}

/** Spalten laut https://download.geonames.org/export/dump/readme.txt */
function readFeature(line) {
  const cells = line.split('\t');
  return {
    name: germanName(cells[1]),
    lat: Number(cells[4]),
    lon: Number(cells[5]),
    group: cells[6],
    kind: cells[7],
    districtCode: cells[12],
    population: Number(cells[14]),
    height: Number(cells[16]),
  };
}

/** Kurz und so, wie man den Ort sucht: „Oberstdorf, Markt“ wird zu „Oberstdorf“. */
function germanName(name) {
  const known = GERMAN_NAMES.get(name) ?? name;
  return known.replace(/,.*/, '').replace(/^(Universitäts- und )?Hansestadt /, '');
}

function isTown({ group, kind }) {
  return kind === MUNICIPALITY || (group === 'P' && !FORMER_TOWNS.has(kind));
}

/** Einzelnen Orten fehlt der Landkreis. Sie bekommen den ihres nächsten Nachbarn. */
function withDistrict(towns, districts) {
  const located = towns.filter(({ districtCode }) => districts.has(districtCode));
  return towns.map((town) => {
    const { districtCode } = districts.has(town.districtCode) ? town : closest(located, town, distanceKm);
    return { ...town, district: districts.get(districtCode) };
  });
}

/** Viele Orte stehen als Dorf und als Gemeinde im Verzeichnis. Es bleibt der Eintrag mit den meisten Einwohnern. */
function uniqueTowns(towns) {
  const unique = new Map();
  for (const town of towns) {
    const key = `${town.name}|${town.district}`;
    const known = unique.get(key);
    if (!known || town.population > known.population) unique.set(key, town);
  }
  return [...unique.values()];
}

function bestStation(town, stations) {
  return closest(stations, town, (station) => {
    const climb = town.height < LOWEST_HEIGHT ? 0 : Math.abs(station.height - town.height);
    return distanceKm(station, town) + climb * KM_PER_METRE_OF_HEIGHT;
  });
}

function closest(candidates, target, distance) {
  let best;
  let shortest = Infinity;
  for (const candidate of candidates) {
    const length = distance(candidate, target);
    if (length < shortest) [best, shortest] = [candidate, length];
  }
  return best;
}

function distanceKm(a, b) {
  const middle = (((a.lat + b.lat) / 2) * Math.PI) / 180;
  return KM_PER_DEGREE * Math.hypot((a.lon - b.lon) * Math.cos(middle), a.lat - b.lat);
}

/** Orte mit gleichem Landkreis und Beobachtungsort teilen sich eine Zeile. Das hält die Datei klein. */
async function writeTowns(towns) {
  const groups = Map.groupBy(towns, ({ district, station }) => JSON.stringify([district, station]));
  const lines = [...groups]
    .sort(([a], [b]) => a.localeCompare(b, 'de'))
    .map(([key, members]) => {
      const [district, station] = JSON.parse(key);
      const names = members.sort((a, b) => a.name.localeCompare(b.name, 'de')).map(townText);
      return JSON.stringify({ district, station, towns: names.join(';') });
    });
  await writeFile(OUTPUT, `[\n${lines.join(',\n')}\n]\n`);
}

/** Größere Orte tragen ihre Einwohner in Tausend, damit die Suche sie zuerst nennt: „Greifswald:59“. */
function townText({ name, population }) {
  if (/[;:]/.test(name)) throw new Error(`Trennzeichen im Namen: ${name}`);
  const thousands = Math.round(population / 1000);
  return thousands > 0 ? `${name}:${thousands}` : name;
}

/** Holt eine Datei aus einem ZIP-Archiv. Das Inhaltsverzeichnis steht am Ende. */
function unzip(archive, wantedName) {
  const end = archive.lastIndexOf('PK\x05\x06', undefined, 'latin1');
  let entry = archive.readUInt32LE(end + 16);
  while (entry < end) {
    const nameLength = archive.readUInt16LE(entry + 28);
    if (archive.toString('utf8', entry + 46, entry + 46 + nameLength) === wantedName) {
      const packedSize = archive.readUInt32LE(entry + 20);
      const local = archive.readUInt32LE(entry + 42);
      const start = local + 30 + archive.readUInt16LE(local + 26) + archive.readUInt16LE(local + 28);
      return inflateRawSync(archive.subarray(start, start + packedSize));
    }
    entry += 46 + nameLength + archive.readUInt16LE(entry + 30) + archive.readUInt16LE(entry + 32);
  }
  throw new Error(`${wantedName} fehlt im Archiv.`);
}

await main();
