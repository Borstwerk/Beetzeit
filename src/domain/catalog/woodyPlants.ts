import type { SiteThingKind, WoodyKind } from '../types';
import { FRUIT_TREES } from './fruitTrees';
import { HEDGES } from './hedges';
import { ORNAMENTAL_TREES } from './ornamentalTrees';
import type { WoodyPlant } from './woodyPlant';

/** Alle Bäume und Hecken, die Beetzeit näher kennt. */
export const WOODY_PLANTS: Readonly<Record<WoodyKind, WoodyPlant>> = {
  ...FRUIT_TREES,
  ...ORNAMENTAL_TREES,
  ...HEDGES,
};

const WOODY_KINDS: Readonly<Partial<Record<SiteThingKind, readonly WoodyKind[]>>> = {
  tree: Object.keys({ ...FRUIT_TREES, ...ORNAMENTAL_TREES }) as WoodyKind[],
  hedge: Object.keys(HEDGES) as WoodyKind[],
};

/** Woraus ein Baum oder eine Hecke bestehen kann. Leer bei Haus, Zaun und Weg. */
export function woodyKindsFor(kind: SiteThingKind): readonly WoodyKind[] {
  return WOODY_KINDS[kind] ?? [];
}
