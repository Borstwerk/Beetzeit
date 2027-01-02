import { describe, expect, it } from 'vitest';
import { planningYear } from '../src/app/openingDay';

describe('Jahr für einen neuen Plan', () => {
  it('ist bis September das laufende und ab Oktober das nächste', () => {
    expect(planningYear(new Date(2027, 0, 2))).toBe(2027);
    expect(planningYear(new Date(2027, 8, 30))).toBe(2027);
    expect(planningYear(new Date(2027, 9, 1))).toBe(2028);
  });
});
