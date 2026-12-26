import type { HedgeKind, WoodyKind } from '../../domain/types';
import type { Habit } from './treeHabits';
import { GOLDEN_AUTUMN, type Foliage } from './treeSeason';

/** Wie ein Baum gewachsen ist und wie sein Laub durchs Jahr geht. */
export interface TreeLook {
  readonly habit: Habit;
  readonly bark: string;
  readonly foliage: Foliage;
  /** Länge eines Blatts, 1 ist üblich, und seine Breite im Verhältnis dazu. */
  readonly leafSize: number;
  readonly leafWidth: number;
  /** Wie dicht das Laub steht, 1 ist üblich. */
  readonly density: number;
}

const YELLOW_AUTUMN: Foliage = { autumn: ['#e2c84a', '#d8b53c', '#b89a44'] };
const COMMON_TREE: TreeLook = {
  habit: 'round',
  bark: '#6f5440',
  foliage: { autumn: GOLDEN_AUTUMN },
  leafSize: 1,
  leafWidth: 0.62,
  density: 1,
};

const TREE_LOOKS: Readonly<Partial<Record<WoodyKind, Partial<TreeLook>>>> = {
  corkscrewWillow: {
    habit: 'twisted',
    bark: '#8a7a4c',
    foliage: YELLOW_AUTUMN,
    leafSize: 0.62,
    leafWidth: 0.3,
    density: 0.95,
  },
  weepingWillow: { habit: 'weeping', foliage: YELLOW_AUTUMN, leafSize: 0.7, leafWidth: 0.26 },
  birch: { bark: '#e4e0d6', foliage: YELLOW_AUTUMN, leafSize: 0.75, density: 0.9 },
  conifer: { habit: 'cone', foliage: { evergreen: '#4a805a' }, leafSize: 0.85, leafWidth: 0.3 },
};

const HEDGE_FOLIAGE: Readonly<Record<HedgeKind, Foliage>> = {
  redCurrant: { autumn: GOLDEN_AUTUMN },
  blackCurrant: { autumn: GOLDEN_AUTUMN },
  gooseberry: { autumn: ['#c9823a', '#a8502f', '#8a4a30'] },
  raspberry: YELLOW_AUTUMN,
  blackberry: { autumn: ['#a8663a', '#8c3f33', '#6f3a30'] },
  thuja: { evergreen: '#4a7d3c' },
  cherryLaurel: { evergreen: '#3f8a3e' },
  privet: { evergreen: '#5b8f45' },
  hornbeam: { autumn: ['#d9b23e', '#a97a3a', '#94693a'] },
};
const COMMON_HEDGE: Foliage = { evergreen: '#4c8446' };

export function treeLookOf(kind: WoodyKind | undefined): TreeLook {
  return { ...COMMON_TREE, ...(kind && TREE_LOOKS[kind]) };
}

export function hedgeFoliageOf(kind: WoodyKind | undefined): Foliage {
  return kind && kind in HEDGE_FOLIAGE ? HEDGE_FOLIAGE[kind as HedgeKind] : COMMON_HEDGE;
}
