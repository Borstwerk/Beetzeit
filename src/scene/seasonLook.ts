import { Color, MathUtils, Vector3 } from 'three';
import { halfDayHours, sunPosition } from '../domain/sun';
import type { DayOfYear } from '../domain/types';

/** So tief steht die Sonne in Grad, wenn sie beim Untergehen schwächer wird. */
const DUSK = 4;

export interface SeasonLook {
  readonly lawn: Color;
  readonly sunColor: Color;
  readonly sunIntensity: number;
  /** Himmelslicht. Gleicht aus, dass die tiefe Wintersonne den Boden kaum erhellt. */
  readonly skyIntensity: number;
  /** Richtung vom Beet zur Sonne. */
  readonly sunDirection: Vector3;
}

interface Keyframe {
  readonly day: DayOfYear;
  readonly lawn: string;
}

const KEYFRAMES: readonly Keyframe[] = [
  { day: 1, lawn: '#7c8060' },
  { day: 60, lawn: '#84925c' },
  { day: 110, lawn: '#7ba34f' },
  { day: 170, lawn: '#6a9c45' },
  { day: 230, lawn: '#8a9c4c' },
  { day: 285, lawn: '#8b8f4b' },
  { day: 334, lawn: '#7f8258' },
  { day: 365, lawn: '#7c8060' },
];

/** Licht und Farben an einem Tag. `hour` ist die Uhrzeit nach dem Sonnenstand. */
export function seasonLook(day: DayOfYear, hour: number, latitude: number): SeasonLook {
  const sun = sunPosition(day, hour, latitude);
  const altitude = (sun.altitude * Math.PI) / 180;
  const azimuth = (sun.azimuth * Math.PI) / 180;
  const warmth = 1 - MathUtils.clamp(sun.altitude / 45, 0, 1);
  return {
    lawn: lawnColor(day),
    sunColor: new Color('#fff6e4').lerp(new Color('#ffcf91'), warmth * 0.7),
    sunIntensity: (2.2 + 1.2 * Math.sin(altitude)) * MathUtils.clamp(sun.altitude / DUSK, 0, 1),
    skyIntensity: 1.5 + 1.3 * MathUtils.clamp(1 - sun.altitude / 30, 0, 1),
    sunDirection: new Vector3(
      Math.sin(azimuth) * Math.cos(altitude),
      Math.sin(altitude),
      -Math.cos(azimuth) * Math.cos(altitude),
    ),
  };
}

/** Die Sonne steht im Film seitlich und wandert vom Nachmittag zum Abend, als Anteil der Zeit bis zum Untergang. */
const FILM_SUN = { from: 0.34, to: 0.68 } as const;
const EVENING = new Color('#ffb066');
/** Stunden vom Mittag bis zum Sonnenuntergang. Darunter ist es im Film kühler Winter, darüber warmer Sommer. */
const SHORT_DAY = 4.5;
const LONG_DAY = 7;

/**
 * Licht im Film. Die Uhrzeit richtet sich nach der Tageslänge, sonst ginge im Winter die Sonne unter. Im Sommer ist die
 * Sonne kräftiger und wärmer als sonst und der Himmel dunkler: So zeichnen die Schatten die Blätter nach.
 */
export function filmLook(day: DayOfYear, progress: number, latitude: number): SeasonLook {
  const halfDay = halfDayHours(day, latitude);
  const share = MathUtils.lerp(FILM_SUN.from, FILM_SUN.to, progress);
  const look = seasonLook(day, 12 + share * halfDay, latitude);
  const summer = MathUtils.smoothstep(halfDay, SHORT_DAY, LONG_DAY);
  return {
    ...look,
    sunColor: look.sunColor.lerp(EVENING, summer * progress * 0.8),
    sunIntensity: MathUtils.lerp(look.sunIntensity, 4.8, summer),
    skyIntensity: MathUtils.lerp(look.skyIntensity, 1.9, summer),
  };
}

function lawnColor(day: DayOfYear): Color {
  const nextIndex = KEYFRAMES.findIndex((frame) => frame.day >= day);
  const next = KEYFRAMES.at(nextIndex);
  const previous = KEYFRAMES[nextIndex - 1] ?? next;
  if (!next || !previous) return new Color();
  const span = next.day - previous.day;
  return new Color(previous.lawn).lerp(new Color(next.lawn), span > 0 ? (day - previous.day) / span : 0);
}
