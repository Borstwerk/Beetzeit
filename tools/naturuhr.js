/**
 * Berechnet aus den Pflanzenbeobachtungen des Deutschen Wetterdienstes, wann die zehn Jahreszeiten der Natur
 * an rund 1100 Orten im Mittel beginnen, und schreibt das Ergebnis nach src/data/places.json.
 *
 * Aufruf: npm run naturuhr (lädt etwa 300 MB, behält davon nur die letzten zehn Jahre)
 */
import { writeFile } from 'node:fs/promises';

const SERVER = 'https://opendata.dwd.de/climate_environment/CDC';
const REPORTS = `${SERVER}/observations_germany/phenology/annual_reporters`;
const STATIONS = `${SERVER}/help/PH_Beschreibung_Phaenologie_Stationen_Jahresmelder.txt`;
const OUTPUT = new URL('../src/data/places.json', import.meta.url);

const FIRST_YEAR = 2016;
const LAST_YEAR = 2025;
const YEARS = Array.from({ length: LAST_YEAR - FIRST_YEAR + 1 }, (_, i) => FIRST_YEAR + i);

/** Kennzahlen der Phasen beim Wetterdienst. */
const PHASE = { bloom: 5, pickable: 29, ripe: 62, colouring: 31, leafFall: 32 };

/** Zeigerpflanzen der zehn Jahreszeiten, in der Reihenfolge des Jahres. */
const SIGNS = [
  { file: 'wild/Wildwachsende_Pflanze_Hasel', phase: PHASE.bloom },
  { file: 'wild/Wildwachsende_Pflanze_Forsythie', phase: PHASE.bloom },
  { file: 'fruit/Obst_Apfel_fruehe_Reife', phase: PHASE.bloom },
  { file: 'wild/Wildwachsende_Pflanze_Schwarzer_Holunder', phase: PHASE.bloom },
  { file: 'wild/Wildwachsende_Pflanze_Sommer-Linde', phase: PHASE.bloom },
  { file: 'fruit/Obst_Apfel_fruehe_Reife', phase: PHASE.pickable },
  { file: 'wild/Wildwachsende_Pflanze_Schwarzer_Holunder', phase: PHASE.ripe },
  { file: 'wild/Wildwachsende_Pflanze_Stiel-Eiche', phase: PHASE.ripe },
  { file: 'wild/Wildwachsende_Pflanze_Stiel-Eiche', phase: PHASE.colouring },
  { file: 'wild/Wildwachsende_Pflanze_Stiel-Eiche', phase: PHASE.leafFall },
];

/** Zweifelhaft, ungültig oder falsch, laut Qualitätsbyte des Wetterdienstes. */
const REJECTED_QUALITY = new Set([5, 7, 8]);
/** Weiter weg vom Jahresmittel ist es ein Schreibfehler oder eine zweite Blüte. */
const MAX_DEVIATION_DAYS = 60;
const MIN_YEARS = 4;
/** So weit reicht der Einfluss eines Nachbarorts. 20 bis 30 km sagen fehlende Orte am besten voraus. */
const REACH_KM = 25;
/** Um so viel muss die Region besser schätzen als der deutsche Durchschnitt, sonst gilt der Durchschnitt. */
const MIN_GAIN = 0.05;

const KM_PER_DEGREE = 111.3;
const MS_PER_DAY = 86_400_000;

async function main() {
  const stations = await loadStations();
  const files = [...new Set(SIGNS.map((sign) => sign.file))];
  const reports = new Map(await Promise.all(files.map(async (file) => [file, await loadReports(file)])));

  const seasons = SIGNS.map(({ file, phase }) =>
    describeSeason(
      reports.get(file).filter((report) => report.phase === phase),
      stations,
    ),
  );
  const startsAt = ({ height, lat, lon }) =>
    seasons.map((season) => Math.round(season.average + season.shiftAt({ height, lat, lon })));
  const observedIds = new Set(seasons.flatMap(({ observed }) => observed.map(({ station }) => station.id)));
  const places = [...observedIds]
    .map((id) => stations.get(id))
    .map((station) => ({
      name: station.name,
      state: station.state,
      height: station.height,
      lat: Number(station.lat.toFixed(2)),
      lon: Number(station.lon.toFixed(2)),
      starts: startsAt(station),
    }))
    .sort((a, b) => a.name.localeCompare(b.name, 'de') || a.state.localeCompare(b.state, 'de'));

  for (const [index, { average, observed, averageError, regionalError, isRegional }] of seasons.entries()) {
    const errors = `Fehler Deutschland ${averageError.toFixed(1)}, Region ${regionalError.toFixed(1)} Tage`;
    const use = isRegional ? 'Region' : 'Durchschnitt';
    console.log(
      `${index + 1}. Tag ${average.toFixed(0)}, ${observed.length} Orte, ${errors}, verwendet: ${use}`,
    );
  }
  const usualStarts = new Map([...observedIds].map((id) => [id, startsAt(stations.get(id))]));
  await writePlaces({
    average: seasons.map(({ average }) => Math.round(average)),
    carryOver: measureCarryOver(reports, usualStarts),
    places,
  });
  console.log(`${places.length} Orte geschrieben.`);
}

/** Wann eine Jahreszeit im Durchschnitt beginnt und wie stark ein Ort davon abweicht. */
function describeSeason(reports, stations) {
  const typicalDays = new Map(
    YEARS.map((year) => [year, median(reports.filter((r) => r.year === year).map((r) => r.day))]),
  );
  // Erst das Jahr abziehen: Sonst wirkte ein Ort früh, nur weil er in warmen Jahren gemeldet hat.
  const deviations = Map.groupBy(
    reports
      .filter(({ stationId }) => stations.has(stationId))
      .map(({ stationId, year, day }) => ({ stationId, days: day - typicalDays.get(year) }))
      .filter(({ days }) => Math.abs(days) <= MAX_DEVIATION_DAYS),
    ({ stationId }) => stationId,
  );
  const observed = [...deviations]
    .filter(([, entries]) => entries.length >= MIN_YEARS)
    .map(([id, entries]) => ({
      station: stations.get(id),
      years: entries.length,
      shift: median(entries.map(({ days }) => days)),
    }));

  const meanShift = mean(observed.map(({ shift }) => shift));
  const perMetre = slope(observed.map(({ station, shift }) => [station.height, shift]));
  const estimate = (place, others) => shiftFromNeighbours(place, others, perMetre) ?? meanShift;

  // Probe aufs Exempel: jeden Ort aus seinen Nachbarn schätzen, als gäbe es ihn nicht.
  const averageError = rootMeanSquare(observed.map(({ shift }) => shift - meanShift));
  const regionalError = rootMeanSquare(
    observed.map((own) => {
      const others = observed.filter((other) => other !== own);
      return estimate(own.station, others) - own.shift;
    }),
  );
  const isRegional = regionalError < averageError * (1 - MIN_GAIN);
  return {
    average: mean([...typicalDays.values()]) + meanShift,
    observed,
    averageError,
    regionalError,
    isRegional,
    shiftAt: (place) => (isRegional ? estimate(place, observed) - meanShift : 0),
  };
}

/**
 * Kommt eine Jahreszeit früher als sonst, kommt es die nächste auch, aber nicht um ebenso viele Tage. Gemessen wird,
 * welcher Anteil im Mittel bleibt: 0 heißt, sie sagt nichts über die nächste, 1 heißt, alles rückt gleich weit.
 */
function measureCarryOver(reports, usualStarts) {
  const deviations = SIGNS.map(
    ({ file, phase }, index) =>
      new Map(
        reports
          .get(file)
          .filter((report) => report.phase === phase && usualStarts.has(report.stationId))
          .map(({ stationId, year, day }) => [
            `${stationId}|${year}`,
            day - usualStarts.get(stationId)[index],
          ])
          .filter(([, days]) => Math.abs(days) <= MAX_DEVIATION_DAYS),
      ),
  );
  return deviations.map((current, index) => {
    const previous = deviations[index - 1];
    if (!previous) return 0;
    const pairs = [...current].filter(([key]) => previous.has(key)).map(([key, y]) => [previous.get(key), y]);
    const share = mean(pairs.map(([x, y]) => x * y)) / mean(pairs.map(([x]) => x ** 2));
    const errorBefore = rootMeanSquare(pairs.map(([, y]) => y));
    const errorAfter = rootMeanSquare(pairs.map(([x, y]) => y - share * x));
    console.log(
      `${index + 1}. übernimmt ${share.toFixed(2)}, Fehler ohne Meldung ${errorBefore.toFixed(1)}, mit ${errorAfter.toFixed(1)} Tage`,
    );
    return Number(share.toFixed(2));
  });
}

/** Mittel der Nachbarorte: Nahe und lange beobachtete zählen mehr, Höhenunterschiede werden ausgeglichen. */
function shiftFromNeighbours(place, observed, perMetre) {
  let sum = 0;
  let total = 0;
  for (const { station, years, shift } of observed) {
    const weight = years * Math.exp(-((distanceKm(place, station) / REACH_KM) ** 2) / 2);
    sum += weight * (shift + perMetre * (place.height - station.height));
    total += weight;
  }
  return total > 0.01 ? sum / total : undefined;
}

async function loadStations() {
  const stations = new Map();
  for await (const [id, name, lat, lon, height, , , , , , state] of rows(STATIONS)) {
    stations.set(Number(id), {
      id: Number(id),
      name: name.replace(/\s*\(Ph\)|, kreisfreie Stadt .*/g, ''),
      lat: Number(lat),
      lon: Number(lon),
      height: Number(height),
      state,
    });
  }
  return stations;
}

/** Alle brauchbaren Meldungen einer Pflanze aus dem Archiv und den laufenden Jahren. */
async function loadReports(file) {
  const [folder, plant] = file.split('/');
  const archive = await latestArchive(`${REPORTS}/${folder}/historical/`, `PH_Jahresmelder_${plant}_`);
  const reports = new Map();
  for (const url of [archive, `${REPORTS}/${folder}/recent/PH_Jahresmelder_${plant}_akt.txt`]) {
    console.log(`Lade ${url}`);
    for await (const [id, yearText, , , phase, date, quality] of rows(url)) {
      const year = Number(yearText);
      if (year < FIRST_YEAR || year > LAST_YEAR || REJECTED_QUALITY.has(Number(quality))) continue;
      const report = { stationId: Number(id), year, phase: Number(phase), day: dayInYear(date, year) };
      // Archiv und laufende Jahre dürfen sich überschneiden, die neuere Meldung zählt.
      reports.set(`${report.stationId}|${year}|${report.phase}`, report);
    }
  }
  return [...reports.values()];
}

/** Im Archiv liegen mehrere Stände. Gebraucht wird der mit dem jüngsten Endjahr. */
async function latestArchive(folder, prefix) {
  const listing = await (await request(folder)).text();
  const pattern = new RegExp(`${prefix}\\d{4}_(\\d{4})_hist\\.txt`, 'g');
  const [latest] = [...listing.matchAll(pattern)].sort((a, b) => Number(b[1]) - Number(a[1]));
  if (!latest) throw new Error(`Kein Archiv für ${prefix} gefunden.`);
  return folder + latest[0];
}

/** Liest eine Tabelle zeilenweise, denn die Archive sind bis zu 100 MB groß. Die Kopfzeile fällt weg. */
async function* rows(url) {
  const response = await request(url);
  let rest = '';
  for await (const chunk of response.body.pipeThrough(new TextDecoderStream('latin1'))) {
    const lines = (rest + chunk).split('\n');
    rest = lines.pop();
    for (const line of lines) {
      const cells = line.split(';').map((cell) => cell.trim());
      if (/^\d+$/.test(cells[0])) yield cells;
    }
  }
}

async function request(url) {
  const response = await fetch(url);
  if (!response.ok) throw new Error(`${url}: ${response.status}`);
  return response;
}

/** Ein Ort je Zeile, damit Änderungen im Vergleich lesbar bleiben. */
async function writePlaces({ average, carryOver, places }) {
  const lines = places.map((place) => JSON.stringify(place)).join(',\n');
  const head = Object.entries({ years: [FIRST_YEAR, LAST_YEAR], average, carryOver })
    .map(([key, values]) => `"${key}":${JSON.stringify(values)}`)
    .join(',\n');
  await writeFile(OUTPUT, `{\n${head},\n"places":[\n${lines}\n]\n}\n`);
}

/** Tag im Jahr. Die Hasel blüht manchmal schon vor Neujahr, dann ist er kleiner als 1. */
function dayInYear(date, year) {
  const [y, m, d] = [date.slice(0, 4), date.slice(4, 6), date.slice(6, 8)].map(Number);
  return Math.round((Date.UTC(y, m - 1, d) - Date.UTC(year, 0, 1)) / MS_PER_DAY) + 1;
}

function distanceKm(a, b) {
  const middle = (((a.lat + b.lat) / 2) * Math.PI) / 180;
  return KM_PER_DEGREE * Math.hypot((a.lon - b.lon) * Math.cos(middle), a.lat - b.lat);
}

function mean(values) {
  return values.reduce((sum, value) => sum + value, 0) / values.length;
}

function median(values) {
  const sorted = [...values].sort((a, b) => a - b);
  const middle = Math.floor(sorted.length / 2);
  return sorted.length % 2 ? sorted[middle] : (sorted[middle - 1] + sorted[middle]) / 2;
}

function rootMeanSquare(values) {
  return Math.sqrt(mean(values.map((value) => value ** 2)));
}

/** Steigung der Ausgleichsgeraden durch die Punkte. */
function slope(points) {
  const meanX = mean(points.map(([x]) => x));
  const meanY = mean(points.map(([, y]) => y));
  const covariance = mean(points.map(([x, y]) => (x - meanX) * (y - meanY)));
  return covariance / mean(points.map(([x]) => (x - meanX) ** 2));
}

await main();
