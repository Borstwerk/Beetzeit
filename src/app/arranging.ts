import { layoutOf } from '../domain/site';
import { openSiteDialog } from '../ui/dialogs/siteDialog';
import type { GardenEditor } from './gardenEditor';
import { createId } from './id';
import type { Store } from './state';

/** Öffnet den Garten von oben und übernimmt, was darin verschoben wurde. */
export function createArranging(store: Store, editor: GardenEditor): () => void {
  const arrange = async (): Promise<void> => {
    store.update({ isPlaying: false });
    const site = await openSiteDialog(layoutOf(store.state.garden), createId);
    if (site) editor.arrange(site);
  };
  return () => void arrange();
}
