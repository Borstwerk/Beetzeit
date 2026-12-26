import { isLocal, type CurrentSeason, type Region } from '../../domain/region';
import type { WeatherReport } from '../../domain/weather';
import { button, h, swatch, withFocusKey } from '../dom';
import { natureColor } from '../natureColors';
import { springText } from '../wording';
import type { PanelActions } from './panel';

const NO_PLACE_YET =
  'Sag Beetzeit, wo dein Garten liegt. Dann passen die Termine zu deiner Gegend. Mehr musst du nicht einstellen.';

/** Die Gegend steckt schon in den Terminen. Hier steht nur, was sie ausmacht. */
export function regionSection(
  actions: PanelActions,
  region: Region,
  { season }: CurrentSeason,
  weather: WeatherReport | undefined,
): HTMLElement {
  const { usual } = region;
  return h(
    'section',
    {},
    h('h2', {}, 'Deine Gegend'),
    h('p', { class: 'nature-season' }, swatch(natureColor(season)), h('strong', {}, season.name)),
    h('p', {}, isLocal(region) ? localText(usual ?? region) : NO_PLACE_YET),
    usual && h('p', {}, 'Dieses Jahr rechnet Beetzeit mit dem, was du draußen gesehen hast.'),
    h(
      'div',
      { class: 'button-row' },
      withFocusKey(
        button(isLocal(region) ? 'Ort ändern' : 'Ort wählen', 'plain-button', actions.onChooseRegion),
        'region',
      ),
      usual && button('Doch nicht gesehen', 'plain-button', actions.onForgetSeason),
      isLocal(region) && weather && withFocusKey(weatherButton(actions, weather), 'weather'),
    ),
  );
}

function weatherButton(actions: PanelActions, { kind }: WeatherReport): HTMLElement {
  return kind === 'off'
    ? button('Vor Frost warnen lassen', 'plain-button', actions.onTurnOnWeather)
    : button('Wetter ausschalten', 'plain-button', actions.onTurnOffWeather);
}

function localText(region: Region): string {
  return `${springText(region)} Neue Termine berücksichtigen das schon, du musst nichts weiter tun.`;
}
