import { isPlanned, planNextYear } from '../domain/nextYear';
import { regionInYear } from '../domain/seasonReports';
import type { Garden } from '../domain/types';
import { openNextYearDialog } from '../ui/dialogs/nextYearDialog';
import { today } from './clock';
import type { GardenEditor } from './gardenEditor';
import { canPlanYear } from './planning';
import type { Presenting } from './presenting';
import type { Store } from './state';

/** Übernimmt den Plan des Vorjahrs in das genannte Jahr, für alle Beete zusammen. */
export function createRepeating(
  store: Store,
  editor: GardenEditor,
  { celebratePlan }: Presenting,
): (year: number) => void {
  const open = async (year: number): Promise<void> => {
    const { garden, region, reports } = store.state;
    const plan = planNextYear({
      garden,
      year: year - 1,
      region: regionInYear(region, reports, year),
      today: today(),
    });
    if (!(await openNextYearDialog(garden, plan))) return;
    editor.applyPlan(plan.plantings, year);
    celebratePlan(year);
  };
  return (year) => void open(year);
}

/** Das gezeigte Jahr, wenn es noch leer ist, sonst das nächste. `undefined`, wenn es nichts zu übernehmen gibt. */
export function yearToRepeatInto(garden: Garden, shownYear: number): number | undefined {
  return [shownYear, shownYear + 1].find(
    (year) => canPlanYear(year) && isPlanned(garden, year - 1) && !isPlanned(garden, year),
  );
}
