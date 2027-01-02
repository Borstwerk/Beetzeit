import type { HarvestSeasonId } from '../../domain/harvestSeasons';
import type { Plan } from '../../domain/planner';
import type { Plant } from '../../domain/types';
import { button, h } from '../dom';
import { createBedFields, groundProblem, type BedDetails, type BedFields } from './bedForm';
import { openDialog } from './dialog';
import {
  closeButton,
  createSteps,
  dialogActions,
  dialogForm,
  moreFields,
  planPatiently,
  problemLine,
  submitButton,
} from './formParts';
import { isEmptyPlan, planStep } from './planStep';
import { NO_WISHES, wishFields, type PlanWishes } from './planWishes';

interface NewBedOptions {
  /** Alles, was zur Wahl steht. */
  readonly plants: readonly Plant[];
  readonly ripensIn: (plant: Plant, season: HarvestSeasonId) => boolean;
  readonly makePlan: (details: BedDetails, wishes: PlanWishes) => Plan;
}

interface NewBed {
  readonly details: BedDetails;
  /** Fehlt, wenn das Beet leer bleiben soll. */
  readonly plan?: Plan;
}

/**
 * Fragt zuerst nach den Lieblingen und dann nach der Größe. Alles Weitere ist freiwillig. Den Plan zeigt das Fenster
 * nur, wenn etwas nicht hineinpasst, sonst steht er gleich im Beet.
 */
export function openNewBedDialog({ makePlan, ...choice }: NewBedOptions): Promise<NewBed | undefined> {
  return openDialog<NewBed>('Neues Beet', (close) => {
    const steps = createSteps();
    const fields = createBedFields(undefined);
    const extras = extraFields(fields);
    const showSize = (wishes?: PlanWishes): void => {
      steps.show([
        sizeForm({
          fields,
          extras,
          isPlanning: wishes !== undefined,
          onBack: showWishes,
          onDone: (details) => {
            if (wishes) offerPlan(details, makePlan(details, wishes));
            else close({ details });
          },
        }),
      ]);
    };
    const offerPlan = (details: BedDetails, plan: Plan): void => {
      if (plan.leftOut.length === 0 && !isEmptyPlan(plan)) {
        close({ details, plan });
        return;
      }
      steps.show(
        planStep({
          plan,
          note: 'Du kannst danach alles einzeln ändern.',
          acceptEmpty: 'Leer anlegen',
          onBack: showWishes,
          onAccept: () => {
            close(isEmptyPlan(plan) ? { details } : { details, plan });
          },
        }),
      );
    };
    // Beide Formulare entstehen nur einmal. So ist beim Zurückgehen noch alles da.
    const wishes = wishForm(choice, close, showSize);
    const showWishes = (): void => {
      steps.show([wishes]);
    };
    showWishes();
    return [steps.element];
  });
}

/** Erste Frage: Was soll wachsen? Ohne Antwort geht es auch, dann bleibt das Beet leer. */
function wishForm(
  choice: Omit<NewBedOptions, 'makePlan'>,
  onCancel: () => void,
  onDone: (wishes?: PlanWishes) => void,
): HTMLElement {
  const submit = submitButton('Weiter');
  const fields = wishFields({
    ...choice,
    wishes: NO_WISHES,
    isShort: true,
    onChange: ({ plantIds }) => {
      submit.disabled = plantIds.length === 0;
    },
  });
  return dialogForm(
    () => {
      onDone(fields.chosen());
    },
    ...fields.elements,
    h(
      'div',
      { class: 'button-row' },
      button('Lieber selbst pflanzen', 'plain-button', () => {
        onDone();
      }),
    ),
    dialogActions(closeButton('Abbrechen', onCancel), submit),
  );
}

interface SizeFormOptions {
  readonly fields: BedFields;
  readonly extras: HTMLElement;
  readonly isPlanning: boolean;
  readonly onBack: () => void;
  readonly onDone: (details: BedDetails) => void;
}

/** Zweite Frage: Wie groß ist es? */
function sizeForm({ fields, extras, isPlanning, onBack, onDone }: SizeFormOptions): HTMLElement {
  const problem = problemLine();
  const submit = submitButton(isPlanning ? 'Wachsen lassen' : 'Anlegen');
  const finish = (): void => {
    const details = fields.details();
    problem.textContent = groundProblem(details) ?? '';
    if (problem.textContent) return;
    if (!isPlanning) onDone(details);
    else {
      void planPatiently(submit, () => {
        onDone(details);
      });
    }
  };
  return dialogForm(
    finish,
    ...fields.basics,
    extras,
    problem,
    dialogActions(button('Zurück', 'plain-button', onBack), submit),
  );
}

function extraFields({ name, extras }: BedFields): HTMLElement {
  return moreFields(
    'Mehr angeben, wenn du magst',
    h('p', { class: 'quiet' }, 'Der Plan richtet sich danach. Stimmt nichts davon, lass es einfach stehen.'),
    name,
    ...extras,
  );
}
