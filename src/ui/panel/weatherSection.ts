import type { Garden, GardenDay } from '../../domain/types';
import {
  frostWarning,
  wateringRain,
  type DayWeather,
  type FrostWarning,
  type WeatherReport,
} from '../../domain/weather';
import { h } from '../dom';
import { calmText, frostText, rainText } from '../weatherText';

/** Frost und Regen der nächsten Tage. Fehlt, solange das niemand eingeschaltet hat. */
export function weatherSection(report: WeatherReport, garden: Garden, today: GardenDay): HTMLElement[] {
  if (report.kind === 'off') return [];
  return [h('section', {}, h('h2', {}, 'Wetter'), ...contentOf(report, garden, today))];
}

function contentOf(
  report: Exclude<WeatherReport, { kind: 'off' }>,
  garden: Garden,
  today: GardenDay,
): HTMLElement[] {
  switch (report.kind) {
    case 'loading':
      return [h('p', { class: 'quiet' }, 'Beetzeit schaut nach dem Wetter …')];
    case 'unavailable':
      return [
        h(
          'p',
          {},
          'Das Wetter lässt sich gerade nicht abrufen. Alles andere funktioniert auch ohne Internet.',
        ),
      ];
    case 'forecast':
      return [...forecastNotes(report.days, garden, today), weatherSource()];
  }
}

function forecastNotes(days: readonly DayWeather[], garden: Garden, today: GardenDay): HTMLElement[] {
  const frost = frostWarning(garden, days, today);
  const rain = wateringRain(days, today);
  return [
    ...(frost ? [frostNote(frost)] : [h('p', {}, calmText(days, today))]),
    ...(rain === undefined ? [] : [h('p', { class: 'note note-good' }, rainText(rain))]),
  ];
}

export function frostNote(frost: FrostWarning): HTMLElement {
  return h(
    'div',
    { class: 'note note-bad' },
    h('strong', {}, frost.lowest <= 0 ? 'Achtung, Frost' : 'Vielleicht Frost am Boden'),
    ...frostText(frost).map((text) => h('p', {}, text)),
  );
}

/** Die Lizenz verlangt den Verweis überall dort, wo die Daten zu sehen sind. */
export function weatherSource(): HTMLElement {
  const link = (href: string, text: string): HTMLElement =>
    h('a', { attributes: { href, target: '_blank', rel: 'noopener' } }, text);
  return h(
    'p',
    { class: 'source' },
    link('https://open-meteo.com/', 'Wetterdaten von Open-Meteo.com'),
    ', gerundet, ',
    link('https://creativecommons.org/licenses/by/4.0/deed.de', 'CC BY 4.0'),
  );
}
