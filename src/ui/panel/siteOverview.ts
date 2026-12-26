import { dayOfYear, formatDay } from '../../domain/calendar';
import { WOODY_PLANTS } from '../../domain/catalog/woodyPlants';
import { isKnownPlant, partnerAdvice, woodyDates } from '../../domain/woodyPlants';
import type { Region } from '../../domain/region';
import { LATITUDE } from '../../domain/shade';
import { sunPosition } from '../../domain/sun';
import type { Bed, SiteThing, WoodyKind } from '../../domain/types';
import { button, h, withFocusKey } from '../dom';
import { countedText } from '../../domain/countedText';
import { clockText, sunText } from '../wording';
import type { PanelActions } from './panel';

/** Der ganze Garten auf einen Blick. */
export interface SiteState {
  readonly beds: readonly { readonly bed: Bed; readonly sunHours: number | undefined }[];
  readonly things: readonly SiteThing[];
  readonly region: Region;
  /** Uhrzeit für Licht und Schatten, nach dem Sonnenstand. */
  readonly hour: number;
}

export const SHADOW_HOURS = { min: 6, max: 19, usual: 10 } as const;

/** Wo es sonnig ist, wie der Schatten wandert und wo sich das ändern lässt. */
export function siteOverview(
  actions: Pick<PanelActions, 'onArrangeGarden' | 'onSelectBed' | 'onChangeHour' | 'onSavePicture'>,
  { beds, things, region, hour }: SiteState,
  day: number,
): HTMLElement[] {
  const knowsShade = beds.some(({ sunHours }) => sunHours !== undefined);
  return [
    h(
      'section',
      { class: 'site-intro' },
      h('h2', {}, 'Dein ganzer Garten'),
      h(
        'p',
        {},
        knowsShade
          ? 'Tippe im Bild auf ein Beet, dann siehst du es aus der Nähe. Zieh daneben, um den Garten zu drehen.'
          : 'Trag Haus, Bäume und Hecken ein. Dann rechnet Beetzeit aus, wie viel Sonne jedes Beet bekommt, und schlägt nur Passendes vor.',
      ),
      h(
        'div',
        { class: 'button-row' },
        withFocusKey(
          button(
            knowsShade ? 'Garten ändern' : 'Garten einzeichnen',
            knowsShade ? 'plain-button' : 'primary-button',
            actions.onArrangeGarden,
          ),
          'arrange',
        ),
        withFocusKey(button('Bild speichern', 'plain-button', actions.onSavePicture), 'picture'),
      ),
    ),
    shadowSection(actions, hour, day),
    ...woodySection(things, region),
    h(
      'section',
      {},
      h('h2', {}, 'Deine Beete'),
      h(
        'ul',
        { class: 'bed-list' },
        ...beds.map(({ bed, sunHours }) =>
          h(
            'li',
            {},
            h(
              'span',
              {},
              h('strong', {}, bed.name),
              sunHours !== undefined && h('span', { class: 'quiet' }, sunText(sunHours)),
            ),
            openButton(bed, actions),
          ),
        ),
      ),
    ),
  ];
}

/** Wann Bäume und Hecken blühen und reif sind. Fehlt, solange von keinem die Art bekannt ist. */
function woodySection(things: readonly SiteThing[], region: Region): HTMLElement[] {
  const kinds = [...new Set(things.filter(isKnownPlant).map(({ plant }) => plant))];
  if (kinds.length === 0) return [];
  return [
    h(
      'section',
      {},
      h('h2', {}, 'Deine Bäume und Hecken'),
      h('ul', { class: 'bed-list' }, ...kinds.map((kind) => woodyItem(kind, things, region))),
    ),
  ];
}

function woodyItem(kind: WoodyKind, things: readonly SiteThing[], region: Region): HTMLElement {
  const { name, many, hint } = WOODY_PLANTS[kind];
  const count = things.filter(({ plant }) => plant === kind).length;
  const { bloom, harvest } = woodyDates(kind, region);
  const dates = [
    ...(bloom === undefined ? [] : [`Blüht etwa ab ${formatDay(bloom)}`]),
    ...(harvest === undefined ? [] : [`Ernte etwa ab ${formatDay(harvest)}`]),
  ];
  const advice = partnerAdvice(things, kind) ?? hint;
  return h(
    'li',
    {},
    h(
      'span',
      {},
      h('strong', {}, countedText(count, name, many)),
      dates.length > 0 && h('span', { class: 'quiet' }, `${dates.join('. ')}.`),
      advice && h('span', { class: 'quiet' }, advice),
    ),
  );
}

function openButton(bed: Bed, { onSelectBed }: Pick<PanelActions, 'onSelectBed'>): HTMLElement {
  const open = button('Öffnen', 'plain-button', () => {
    onSelectBed(bed.id);
  });
  open.setAttribute('aria-label', `${bed.name} öffnen`);
  return withFocusKey(open, `bed-${bed.id}`);
}

function sunClock(hour: number, day: number): string {
  const isDark = sunPosition(dayOfYear(day), hour, LATITUDE).altitude <= 0;
  return isDark ? `${clockText(hour, day)}, noch oder schon dunkel` : clockText(hour, day);
}

/** Der Regler zeichnet sich selbst nach. Die Leiste bleibt dabei stehen, sonst risse der Zug am Regler ab. */
function shadowSection(
  { onChangeHour }: Pick<PanelActions, 'onChangeHour'>,
  hour: number,
  day: number,
): HTMLElement {
  const label = h('strong', {}, sunClock(hour, day));
  const slider = h('input', {
    class: 'hour-slider',
    attributes: {
      type: 'range',
      min: String(SHADOW_HOURS.min),
      max: String(SHADOW_HOURS.max),
      step: '0.5',
      value: String(hour),
      'aria-label': 'Uhrzeit',
    },
  });
  slider.setAttribute('aria-valuetext', sunClock(hour, day));
  slider.addEventListener('input', () => {
    const chosen = Number(slider.value);
    label.textContent = sunClock(chosen, day);
    slider.setAttribute('aria-valuetext', sunClock(chosen, day));
    onChangeHour(chosen);
  });
  return h(
    'section',
    {},
    h('h2', {}, 'Schatten im Tageslauf'),
    h('p', {}, 'Zieh am Regler und sieh zu, wie der Schatten wandert. ', label),
    withFocusKey(slider, 'hour'),
  );
}
