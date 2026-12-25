import type { Plant } from '../../types';
import { NIGHTSHADES } from './nightshades';
import { CUCURBITS } from './cucurbits';
import { BRASSICAS } from './brassicas';
import { UMBELLIFERS } from './umbellifers';
import { COMPOSITES } from './composites';
import { LEGUMES } from './legumes';
import { ALLIUMS } from './alliums';
import { MINTS } from './mints';
import { OTHERS } from './others';
import { BERRIES } from './berries';

export const PLANTS: readonly Plant[] = [
  ...NIGHTSHADES,
  ...CUCURBITS,
  ...BRASSICAS,
  ...UMBELLIFERS,
  ...COMPOSITES,
  ...LEGUMES,
  ...ALLIUMS,
  ...MINTS,
  ...OTHERS,
  ...BERRIES,
];
