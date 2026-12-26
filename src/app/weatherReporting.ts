import { findPlace, type Place } from '../domain/places';
import { isLocal, type Region } from '../domain/region';
import { readForecast, type WeatherReport } from '../domain/weather';
import { askForWeather } from '../ui/dialogs/weatherDialog';
import { readSetting, writeSetting } from './browserStorage';
import type { AppState, Store } from './state';

const KEY = 'beetzeit.wetter';
const ON = 'an';
const SERVICE_URL = 'https://api.open-meteo.com/v1/forecast';
/** Heute und die nächsten drei Tage. Weiter voraus wird die Vorhersage zu ungenau für eine Warnung. */
const FORECAST_DAYS = 4;
const PATIENCE_MS = 10_000;
/** Bleibt die Seite lange offen, holt sie beim nächsten Hinsehen neues Wetter. */
const FRESH_FOR_MS = 3 * 60 * 60 * 1000;
/** Rundet auf rund zehn Kilometer, damit niemand den Garten daraus findet. */
const DEGREE_STEPS = 10;
const HEIGHT_STEP_M = 50;

/** Ab Werk aus. Ohne Ort gibt es kein Wetter. */
export function loadWeather(region: Region): WeatherReport {
  return readSetting(KEY) === ON && isLocal(region) ? { kind: 'loading' } : { kind: 'off' };
}

interface WeatherSwitch {
  readonly onTurnOnWeather: () => void;
  readonly onTurnOffWeather: () => void;
}

/** Ein- und Ausschalten. Eingeschaltet wird erst, nachdem jemand gelesen hat, was ins Internet geht. */
export function createWeatherSwitch(store: Store): WeatherSwitch {
  const turnOn = async (): Promise<void> => {
    if (!(await askForWeather(store.state.region.name))) return;
    writeSetting(KEY, ON);
    store.update({ weather: { kind: 'loading' } });
  };
  return {
    onTurnOnWeather: () => void turnOn(),
    onTurnOffWeather: () => {
      turnOff(store);
    },
  };
}

/** Holt das Wetter, sobald es eingeschaltet ist, für einen neuen Ort und wenn das alte veraltet ist. */
export function connectWeather(store: Store): void {
  let shownFor: Region | undefined;
  let fetchedAt = 0;
  const refresh = async (): Promise<void> => {
    const { region } = store.state;
    shownFor = region;
    fetchedAt = Date.now();
    const weather = await fetchWeather(region);
    // Inzwischen kann jemand ausgeschaltet oder den Ort gewechselt haben.
    if (isOn(store.state) && store.state.region === region) store.update({ weather });
  };
  const follow = ({ weather, region }: AppState): void => {
    if (weather.kind === 'off') {
      shownFor = undefined;
    } else if (!isLocal(region)) {
      turnOff(store);
    } else if (region !== shownFor) {
      shownFor = region;
      store.update({ weather: { kind: 'loading' } });
      void refresh();
    }
  };
  store.subscribe(follow);
  document.addEventListener('visibilitychange', () => {
    const isOld = Date.now() - fetchedAt > FRESH_FOR_MS;
    if (!document.hidden && isOld && isOn(store.state)) void refresh();
  });
  follow(store.state);
}

function isOn({ weather }: AppState): boolean {
  return weather.kind !== 'off';
}

function turnOff(store: Store): void {
  writeSetting(KEY, undefined);
  store.update({ weather: { kind: 'off' } });
}

async function fetchWeather(region: Region): Promise<WeatherReport> {
  try {
    const { places } = await import('../data/places.json');
    const place = findPlace(places, region);
    if (!place) return { kind: 'unavailable' };
    const response = await fetch(forecastUrl(place), {
      credentials: 'omit',
      referrerPolicy: 'no-referrer',
      signal: AbortSignal.timeout(PATIENCE_MS),
    });
    const days = response.ok ? readForecast(await response.json()) : undefined;
    return days ? { kind: 'forecast', days } : { kind: 'unavailable' };
  } catch {
    // Ohne Internet ist das der Normalfall und kein Fehler.
    return { kind: 'unavailable' };
  }
}

/** Alles, was an den Wetterdienst geht. */
export function forecastUrl({ lat, lon, height }: Pick<Place, 'lat' | 'lon' | 'height'>): string {
  const query = new URLSearchParams({
    latitude: roughly(lat),
    longitude: roughly(lon),
    // Ohne Höhe nähme der Dienst die des gerundeten Punkts, und der kann auf einem Berg liegen.
    elevation: String(Math.round(height / HEIGHT_STEP_M) * HEIGHT_STEP_M),
    daily: 'temperature_2m_min,precipitation_sum',
    timezone: 'Europe/Berlin',
    forecast_days: String(FORECAST_DAYS),
  });
  return `${SERVICE_URL}?${query.toString()}`;
}

function roughly(degrees: number): string {
  return (Math.round(degrees * DEGREE_STEPS) / DEGREE_STEPS).toFixed(1);
}
