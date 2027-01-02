import type { Bed } from '../../domain/types';
import { button } from '../dom';
import { createBedFields, groundProblem, type BedDetails } from './bedForm';
import { openDialog } from './dialog';
import { closeButton, dialogActions, dialogForm, problemLine, submitButton } from './formParts';

type BedDialogResult = { readonly kind: 'save'; readonly details: BedDetails } | { readonly kind: 'remove' };

/** Ändert Name, Art, Größe und Form. `findProblem` sagt, warum etwas davon nicht geht. */
export function openBedDialog(
  bed: Bed,
  findProblem: (details: BedDetails) => string | undefined,
): Promise<BedDialogResult | undefined> {
  return openDialog<BedDialogResult>('Beet ändern', (close) => {
    const { name, basics, extras, details } = createBedFields(bed);
    const problem = problemLine();
    const save = (): void => {
      const entered = details();
      problem.textContent = groundProblem(entered) ?? findProblem(entered) ?? '';
      if (!problem.textContent) close({ kind: 'save', details: entered });
    };
    const remove = button('Beet löschen', 'plain-button danger', () => {
      close({ kind: 'remove' });
    });
    return [
      dialogForm(
        save,
        name,
        ...basics,
        ...extras,
        problem,
        dialogActions(remove, closeButton('Abbrechen', close), submitButton('Übernehmen')),
      ),
    ];
  });
}
