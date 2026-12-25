import { Color, Vector3 } from 'three';
import { sunPosition } from '../domain/sun';
import type { DayOfYear } from '../domain/types';

/** Licht um zehn Uhr vormittags: hoch genug für den ganzen Sommer, mit sichtbaren Schatten. */
const VIEW_HOUR = 10;

export interface SeasonLook {
  readonly skyTop: Color;
  readonly skyBottom: Color;
  readonly meadow: Color;
  readonly sunColor: Color;
  readonly sunIntensity: number;
  /** Himmelslicht. Gleicht aus, dass die tiefe Wintersonne den Boden kaum erhellt. */
  readonly skyIntensity: number;
  /** Richtung vom Beet zur Sonne. */
  readonly sunDirection: Vector3;
}

interface Keyframe {
  readonly day: DayOfYear;
  readonly skyTop: string;
  readonly skyBottom: string;
  readonly meadow: string;
}

const KEYFRAMES: readonly Keyframe[] = [
  { day: 1, skyTop: '#a4b0ba', skyBottom: '#e2e4e2', meadow: '#7c8060' },
  { day: 60, skyTop: '#a9bfcc', skyBottom: '#e3e8e4', meadow: '#84925c' },
  { day: 110, skyTop: '#8fc0de', skyBottom: '#e2efe9', meadow: '#7ba34f' },
  { day: 170, skyTop: '#6db3e0', skyBottom: '#dff0f0', meadow: '#6a9c45' },
  { day: 230, skyTop: '#7db4d6', skyBottom: '#f1ead2', meadow: '#8a9c4c' },
  { day: 285, skyTop: '#a3b9c9', skyBottom: '#f0dcbc', meadow: '#8b8f4b' },
  { day: 334, skyTop: '#a8b3bd', skyBottom: '#dde0de', meadow: '#7f8258' },
  { day: 365, skyTop: '#a4b0ba', skyBottom: '#e2e4e2', meadow: '#7c8060' },
];

export function seasonLook(day: DayOfYear, latitude: number): SeasonLook {
  const sun = sunPosition(day, VIEW_HOUR, latitude);
  const altitude = (sun.altitude * Math.PI) / 180;
  const azimuth = (sun.azimuth * Math.PI) / 180;
  const warmth = 1 - Math.min(1, sun.altitude / 45);
  return {
    skyTop: blend(day, 'skyTop'),
    skyBottom: blend(day, 'skyBottom'),
    meadow: blend(day, 'meadow'),
    sunColor: new Color('#fff6e4').lerp(new Color('#ffcf91'), warmth * 0.7),
    sunIntensity: 2.2 + 1.2 * Math.sin(altitude),
    skyIntensity: 1.5 + 1.3 * Math.max(0, 1 - sun.altitude / 30),
    sunDirection: new Vector3(
      Math.sin(azimuth) * Math.cos(altitude),
      Math.sin(altitude),
      -Math.cos(azimuth) * Math.cos(altitude),
    ),
  };
}

function blend(day: DayOfYear, key: 'skyTop' | 'skyBottom' | 'meadow'): Color {
  const nextIndex = KEYFRAMES.findIndex((frame) => frame.day >= day);
  const next = KEYFRAMES.at(nextIndex);
  const previous = KEYFRAMES[nextIndex - 1] ?? next;
  if (!next || !previous) return new Color();
  const span = next.day - previous.day;
  return new Color(previous[key]).lerp(new Color(next[key]), span > 0 ? (day - previous.day) / span : 0);
}
