import { gardenDay } from '../../domain/calendar';
import { findPlaces, nearestPlaces, type Place } from '../../domain/places';
import { APPLE_BLOSSOM, GERMANY, natureSeasonAt, type Region } from '../../domain/region';
import { button, h } from '../dom';
import { seasonStartText } from '../wording';
import { openDialog } from './dialog';
import { createRegionMap } from './regionMap';

export interface RegionDialogOptions {
  readonly places: readonly Place[];
  /** Zeitraum der Beobachtungen, z. B. [2016, 2025]. */
  readonly years: readonly number[];
  readonly region: Region;
}

const MAX_RESULTS = 5;
/** Neben der Karte genügen wenige Orte zur Wahl. */
const MAX_NEARBY = 3;
const DWD_URL = 'https://www.dwd.de/DE/klimaumwelt/klimaueberwachung/phaenologie/phaenologie_node.html';

/** Lässt einen Beobachtungsort in der Nähe wählen, über den Namen oder die Karte. */
export function openRegionDialog({
  places,
  years,
  region,
}: RegionDialogOptions): Promise<Region | undefined> {
  return openDialog<Region>('Naturuhr stellen', (close) => {
    let chosen = places.find(
      ({ name, starts }) => name === region.name && String(starts) === String(region.starts),
    );

    const submit = h('button', { class: 'primary-button', attributes: { type: 'submit' } }, 'Übernehmen');
    const results = h('ul', { class: 'place-list' });
    const summary = h('p', { class: 'place-summary', attributes: { role: 'status' } });
    const map = createRegionMap(places, (position) => {
      search.value = '';
      showPlaces(nearestPlaces(places, position, MAX_NEARBY));
      // Auf dem Handy steht die Auswahl über der Karte und kann aus dem Bild gescrollt sein.
      search.scrollIntoView({ block: 'nearest' });
    });

    const choose = (place: Place | undefined): void => {
      chosen = place;
      submit.disabled = !place;
      summary.textContent = place ? summaryText(place) : '';
      map.mark(place);
    };
    const showPlaces = (found: readonly Place[]): void => {
      results.replaceChildren(...found.map((place, index) => placeOption(place, index === 0, choose)));
      choose(found[0]);
    };

    const search = h('input', {
      class: 'search',
      attributes: { type: 'search', placeholder: 'Ort suchen', 'aria-label': 'Ort suchen' },
    });
    search.addEventListener('input', () => {
      const found = findPlaces(places, search.value, MAX_RESULTS);
      showPlaces(found);
      if (found.length === 0 && search.value.trim()) {
        summary.textContent = `„${search.value.trim()}“ ist kein Beobachtungsort. Such die nächste Stadt oder tippe auf der Karte in deine Gegend.`;
      }
    });
    showPlaces(chosen ? [chosen] : []);

    const form = h(
      'form',
      { class: 'region-form' },
      h(
        'p',
        {},
        'Wo gärtnerst du? Such deinen Ort oder tippe auf die Karte. Gibt es mehrere, nimm den in ähnlicher Höhe.',
      ),
      h('div', { class: 'region-choice' }, search, results, summary),
      h('div', { class: 'region-overview' }, map.element, mapLegend()),
      sourceNote(years),
      h(
        'div',
        { class: 'dialog-actions' },
        region !== GERMANY &&
          button('Ohne Ort', 'plain-button', () => {
            close(GERMANY);
          }),
        button('Abbrechen', 'plain-button', () => {
          close();
        }),
        submit,
      ),
    );
    form.addEventListener('submit', (event) => {
      event.preventDefault();
      if (chosen) close({ name: chosen.name, starts: chosen.starts });
    });
    return [form];
  });
}

function placeOption(place: Place, isChecked: boolean, onChoose: (place: Place) => void): HTMLElement {
  const input = h('input', { attributes: { type: 'radio', name: 'place' } });
  input.checked = isChecked;
  input.addEventListener('change', () => {
    onChoose(place);
  });
  return h(
    'li',
    {},
    h(
      'label',
      { class: 'place' },
      input,
      h(
        'span',
        {},
        h('strong', {}, place.name),
        h('span', { class: 'quiet' }, `${place.state}, ${place.height}\u00a0m`),
      ),
    ),
  );
}

function summaryText(place: Place): string {
  // Das Jahr ist gleichgültig, es geht um das langjährige Mittel.
  const blossom = gardenDay(0, place.starts[APPLE_BLOSSOM] ?? 0);
  return `Der Apfel blüht hier ${seasonStartText(natureSeasonAt(place, blossom))}.`;
}

function mapLegend(): HTMLElement {
  return h(
    'p',
    { class: 'map-legend' },
    'Apfelblüte früh',
    h('span', { class: 'map-scale', attributes: { 'aria-hidden': 'true' } }),
    'spät',
  );
}

function sourceNote([first = 0, last = 0]: readonly number[]): HTMLElement {
  const link = h(
    'a',
    { attributes: { href: DWD_URL, target: '_blank', rel: 'noopener' } },
    'Deutscher Wetterdienst',
  );
  return h(
    'p',
    { class: 'source' },
    `Beobachtungen ${first} bis ${last}: `,
    link,
    ' (CC BY 4.0), eigene Auswertung. Der gewählte Ort bleibt in diesem Browser.',
  );
}
