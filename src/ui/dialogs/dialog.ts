import { button, h } from '../dom';
import { dialogActions } from './formParts';

/**
 * Öffnet ein Dialogfenster und wartet auf das Ergebnis. `build` bekommt eine Funktion, die das Fenster mit
 * einem Ergebnis schließt. Escape schließt es ohne Ergebnis.
 */
export function openDialog<Result>(
  title: string,
  build: (close: (result?: Result) => void) => readonly HTMLElement[],
): Promise<Result | undefined> {
  return new Promise((resolve) => {
    let result: Result | undefined;
    const heading = h('h2', { attributes: { id: 'dialog-title' } }, title);
    const dialog = h('dialog', { class: 'dialog', attributes: { 'aria-labelledby': heading.id } }, heading);
    dialog.append(
      ...build((value) => {
        result = value;
        dialog.close();
      }),
    );
    dialog.addEventListener('close', () => {
      dialog.remove();
      resolve(result);
    });
    document.body.append(dialog);
    dialog.showModal();
    // Der Browser rollt sonst bis zum ersten Bedienelement, und auf dem Handy fehlt die Überschrift.
    dialog.scrollTop = 0;
  });
}

/** Rückfrage vor etwas, das sich später nicht mehr zurückholen lässt. */
export async function askToConfirm(title: string, text: string, action: string): Promise<boolean> {
  const answer = await openDialog<boolean>(title, (close) => [
    h('p', {}, text),
    dialogActions(
      button('Abbrechen', 'plain-button', () => {
        close(false);
      }),
      button(action, 'plain-button danger', () => {
        close(true);
      }),
    ),
  ]);
  return answer === true;
}
