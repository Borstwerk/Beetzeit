import { gardenDay } from '../../domain/calendar';
import { nearestPlaces, type Place } from '../../domain/places';
import { APPLE_BLOSSOM, GERMANY, natureSeasonAt, type Region } from '../../domain/region';
import { createTownSearch, type Town } from '../../domain/towns';
import { button, h } from '../dom';
import { seasonStartText } from '../wording';
import { openDialog } from './dialog';
import { createRegionMap } from './regionMap';

export interface RegionDialogOptions {
  readonly places: readonly Place[];
  readonly towns: readonly Town[];
  /** Zeitraum der Beobachtungen, z. B. [2016, 2025]. */
  readonly years: readonly number[];
  readonly region: Region;
}

const MAX_RESULTS = 5;
/** Neben der Karte genügen wenige Orte zur Wahl. */
const MAX_NEARBY = 3;
const GEONAMES_URL = 'https://www.geonames.org/';
const DWD_URL = 'https://www.dwd.de/DE/klimaumwelt/klimaueberwachung/phaenologie/phaenologie_node.html';

/** Eine Zeile der Auswahl: ein gesuchter Ort oder ein Beobachtungsort von der Karte. */
interface Option {
  readonly title: string;
  readonly detail: string;
  /** Wo die Natur für diesen Ort beobachtet wird. */
  readonly place: Place;
}

/** Lässt den eigenen Ort suchen oder auf der Karte antippen und findet dazu den Beobachtungsort. */
export function openRegionDialog({
  places,
  towns,
  years,
  region,
}: RegionDialogOptions): Promise<Region | undefined> {
  return openDialog<Region>('Naturuhr stellen', (close) => {
    const searchTowns = createTownSearch(towns);
    const placesByName = new Map(places.map((place) => [place.name, place]));
    let chosen = places.find(
      ({ name, starts }) => name === region.name && String(starts) === String(region.starts),
    );

    const submit = h('button', { class: 'primary-button', attributes: { type: 'submit' } }, 'Übernehmen');
    const results = h('ul', { class: 'place-list' });
    const summary = h('p', { class: 'place-summary', attributes: { role: 'status' } });
    const moreHint = h(
      'p',
      { class: 'quiet', attributes: { hidden: '' } },
      'Es gibt noch mehr Treffer. Schreib weiter oder ergänze den Landkreis.',
    );
    const map = createRegionMap(places, (position) => {
      search.value = '';
      moreHint.hidden = true;
      showOptions(nearestPlaces(places, position, MAX_NEARBY).map(placeOption));
      // Auf dem Handy steht die Auswahl über der Karte und kann aus dem Bild gescrollt sein.
      search.scrollIntoView({ block: 'nearest' });
    });

    const choose = (option: Option | undefined): void => {
      chosen = option?.place;
      submit.disabled = !option;
      summary.textContent = option ? summaryText(option) : '';
      map.mark(chosen);
    };
    const showOptions = (options: readonly Option[]): void => {
      results.replaceChildren(...options.map((option, index) => optionItem(option, index === 0, choose)));
      choose(options[0]);
    };
    const townOption = ({ name, district, station }: Town): Option[] => {
      const place = placesByName.get(station);
      return place ? [{ title: name, detail: district, place }] : [];
    };

    const search = h('input', {
      class: 'search',
      attributes: {
        type: 'search',
        placeholder: 'Ort suchen',
        'aria-label': 'Ort suchen',
        autocomplete: 'off',
      },
    });
    search.addEventListener('input', () => {
      // Einer mehr als gezeigt wird, um zu merken, ob es weitere gibt.
      const found = searchTowns(search.value, MAX_RESULTS + 1);
      showOptions(found.slice(0, MAX_RESULTS).flatMap(townOption));
      const query = search.value.trim();
      if (found.length === 0 && query) {
        summary.textContent = `„${query}“ steht nicht im Verzeichnis. Tippe auf der Karte in deine Gegend.`;
      }
      moreHint.hidden = found.length <= MAX_RESULTS;
    });
    showOptions(chosen ? [placeOption(chosen)] : []);

    const form = h(
      'form',
      { class: 'region-form' },
      h(
        'p',
        {},
        'Wo gärtnerst du? Such deinen Ort. Oder tippe auf die Karte und nimm den Beobachtungsort in ähnlicher Höhe.',
      ),
      h('div', { class: 'region-choice' }, search, results, moreHint, summary),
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

function placeOption(place: Place): Option {
  return { title: place.name, detail: `${place.state}, ${place.height}\u00a0m`, place };
}

function optionItem(option: Option, isChecked: boolean, onChoose: (option: Option) => void): HTMLElement {
  const input = h('input', { attributes: { type: 'radio', name: 'place' } });
  input.checked = isChecked;
  input.addEventListener('change', () => {
    onChoose(option);
  });
  return h(
    'li',
    {},
    h(
      'label',
      { class: 'place' },
      input,
      h('span', {}, h('strong', {}, option.title), h('span', { class: 'quiet' }, option.detail)),
    ),
  );
}

function summaryText({ title, place }: Option): string {
  // Das Jahr ist gleichgültig, es geht um das langjährige Mittel.
  const blossom = gardenDay(0, place.starts[APPLE_BLOSSOM] ?? 0);
  const start = seasonStartText(natureSeasonAt(place, blossom));
  return title === place.name
    ? `Der Apfel blüht hier ${start}.`
    : `Beobachtet wird in ${place.name}. Der Apfel blüht dort ${start}.`;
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
  return h(
    'p',
    { class: 'source' },
    `Beobachtungen ${first} bis ${last}: `,
    externalLink(DWD_URL, 'Deutscher Wetterdienst'),
    ', eigene Auswertung. Ortsnamen: ',
    externalLink(GEONAMES_URL, 'GeoNames'),
    '. Beides CC BY 4.0. Der gewählte Ort bleibt in diesem Browser.',
  );
}

function externalLink(href: string, text: string): HTMLElement {
  return h('a', { attributes: { href, target: '_blank', rel: 'noopener' } }, text);
}
