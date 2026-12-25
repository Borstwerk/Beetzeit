import type { DayOfYear } from './types';

export interface SunPosition {
  /** Höhe über dem Horizont in Grad. */
  readonly altitude: number;
  /** Himmelsrichtung in Grad: 0 = Norden, 90 = Osten, 180 = Süden. */
  readonly azimuth: number;
}

const RAD = Math.PI / 180;
const EARTH_TILT = 23.44;

/** Sonnenstand zur wahren Sonnenzeit. Näherung auf etwa ein Grad, für Licht und Schatten genau genug. */
export function sunPosition(day: DayOfYear, solarHour: number, latitude: number): SunPosition {
  const declination = -EARTH_TILT * Math.cos(((2 * Math.PI) / 365) * (day + 10)) * RAD;
  const hourAngle = (solarHour - 12) * 15 * RAD;
  const lat = latitude * RAD;
  const sinAltitude =
    Math.sin(lat) * Math.sin(declination) + Math.cos(lat) * Math.cos(declination) * Math.cos(hourAngle);
  const altitude = Math.asin(sinAltitude);
  const azimuthFromSouth = Math.atan2(
    Math.sin(hourAngle),
    Math.cos(hourAngle) * Math.sin(lat) - Math.tan(declination) * Math.cos(lat),
  );
  return { altitude: altitude / RAD, azimuth: 180 + azimuthFromSouth / RAD };
}
