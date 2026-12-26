import { siteFrom, type GardenLayout } from '../../domain/site';
import type { GardenSite } from '../../domain/types';
import { button, h } from '../dom';
import { openDialog } from './dialog';
import { closeButton, dialogActions } from './formParts';
import { SiteEditor } from './siteEditor';

/** Der Garten von oben zum Anordnen: Beete schieben, Haus und Bäume eintragen und dabei sehen, wo Schatten ist. */
export function openSiteDialog(
  initial: GardenLayout,
  createId: () => string,
): Promise<GardenSite | undefined> {
  return openDialog('Dein Garten von oben', (close) => {
    const editor = new SiteEditor(initial, createId);
    return [
      h(
        'p',
        { class: 'quiet' },
        'Zieh alles dorthin, wo es bei dir steht. Je dunkler die Wiese, desto weniger Sonne kommt dort im Sommerhalbjahr an.',
      ),
      editor.element,
      dialogActions(
        closeButton('Abbrechen', close),
        button('Übernehmen', 'primary-button', () => {
          close(siteFrom(editor.currentLayout));
        }),
      ),
    ];
  });
}
