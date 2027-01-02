import type { Plan } from '../../domain/planner';
import type { HarvestSeasonId } from '../../domain/harvestSeasons';
import type { Plant } from '../../domain/types';
import { h, onlyShown } from '../dom';
import { openDialog } from './dialog';
import { createSteps } from './formParts';
import { planStep } from './planStep';
import { wishStep, type PlanWishes } from './planWishes';

interface PlanDialogOptions {
  readonly bedName: string;
  readonly year: number;
  /** Der neue Plan ersetzt den bisherigen, statt ihn zu ergänzen. */
  readonly isReplanning: boolean;
  /** Alles, was zur Wahl steht. */
  readonly plants: readonly Plant[];
  /** Auswahl vom letzten Mal. */
  readonly wishes: PlanWishes;
  /** Wird die Pflanze in diesem Beet und Jahr zu dieser Zeit reif? */
  readonly ripensIn: (plant: Plant, season: HarvestSeasonId) => boolean;
  readonly makePlan: (wishes: PlanWishes) => Plan;
  /** Merkt sich die Auswahl, auch wenn das Fenster danach ohne Ergebnis zugeht. */
  readonly onWish: (wishes: PlanWishes) => void;
}

const REPLACES =
  'Dein bisheriger Plan verschwindet erst, wenn du am Ende auf „So anlegen“ tippst. Was schon in der Erde ist, bleibt stehen.';

const CHANGEABLE = 'Du kannst danach alles einzeln ändern.';

/** Fragt nach Lieblingspflanzen und zeigt den Plan dazu. Ergebnis ist der Plan, der angelegt werden soll. */
export function openPlanDialog(options: PlanDialogOptions): Promise<Plan | undefined> {
  const { bedName, year, isReplanning } = options;
  return openDialog(`${bedName} ${year} ${isReplanning ? 'neu planen' : 'füllen'}`, (close) => {
    const steps = createSteps();
    const cancel = (): void => {
      close();
    };
    const showWishes = (wishes: PlanWishes): void => {
      const { plants, ripensIn } = options;
      steps.show(wishStep({ plants, wishes, ripensIn, onCancel: cancel, onDone: showPlan }));
    };
    const showPlan = (wishes: PlanWishes): void => {
      options.onWish(wishes);
      const plan = options.makePlan(wishes);
      steps.show(
        planStep({
          plan,
          note: isReplanning ? CHANGEABLE : `Was schon im Beet steht, bleibt. ${CHANGEABLE}`,
          onBack: () => {
            showWishes(wishes);
          },
          onAccept: () => {
            close(plan);
          },
        }),
      );
    };
    showWishes(options.wishes);
    return onlyShown(isReplanning && h('p', { class: 'note note-good' }, REPLACES), steps.element);
  });
}
