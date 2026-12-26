import type { DoneMark, SeasonEventKind } from '../types';
import { asCount, asList, asOneOf, asRecord } from './fields';

const TASK_KINDS: readonly SeasonEventKind[] = [
  'sow',
  'plantOut',
  'harvest',
  'bloom',
  'clear',
  'cut',
  'feed',
  'protect',
];
export const LAST_YEAR = 9999;

/** Was an einer Pflanzung oder einem Baum schon erledigt ist. */
export function readDoneMarks(list: unknown): readonly DoneMark[] {
  return asList(list).map((entry) => {
    const { kind, year } = asRecord(entry);
    return { kind: asOneOf(kind, TASK_KINDS), year: asCount(year, LAST_YEAR) };
  });
}
