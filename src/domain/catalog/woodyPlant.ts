import type { DayOfYear, WoodyWork } from '../types';
import type { YearlyJob } from './care';

/** Zeitspanne im deutschen Durchschnitt. */
export interface Span {
  readonly start: DayOfYear;
  readonly days: number;
}

/** Ob ein zweiter Baum derselben Obstart in der Nähe blühen muss. */
type PartnerNeed = 'always' | 'dependsOnVariety' | 'never';

/** Baum oder Hecke im Gartenplan mit allem, was dort im Jahr geschieht. */
export interface WoodyPlant {
  readonly name: string;
  readonly many: string;
  /** `color` fehlt, wo die Blüte niemandem auffällt. */
  readonly blossom?: Span & { readonly color?: string };
  /** Was es zu ernten gibt, und wie es reif aussieht. */
  readonly fruits?: string;
  /** Dieselbe Pflanze, wie sie auch im Beet wachsen kann. */
  readonly bedPlant?: string;
  readonly fruitColor?: string;
  readonly partner?: PartnerNeed;
  readonly jobs: Readonly<Partial<Record<WoodyWork, YearlyJob>>>;
  /** Was sonst zu wissen ist, zum Beispiel warum eine Arbeit fehlt. */
  readonly hint?: string;
}
