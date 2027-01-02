import { gardenToGive, writeGift } from '../domain/gift';
import { notesOf } from '../domain/gardenNotes';
import { journalOf, photoIdsIn } from '../domain/journal';
import { ownTasksOf } from '../domain/ownTasks';
import { isLocal } from '../domain/region';
import { NO_GIFT_WISHES, openGiftDialog, type GiftWishes } from '../ui/dialogs/giftDialog';
import { collectPhotos } from './backup';
import { downloadFile, fileNameOf } from './download';
import type { Announce } from './gardenEditor';
import { createId } from './id';
import { pageWithGift } from './ownPage';
import type { PhotoStore } from './photoStore';
import type { Store } from './state';

/** Gibt den Garten samt Beetzeit als eine einzige Datei weiter. */
export function createGiving(
  store: Store,
  photos: PhotoStore,
  openNotes: () => Promise<void>,
  announce: Announce,
): () => void {
  const save = async ({ to, from, words, withDiary, withRegion }: GiftWishes): Promise<void> => {
    const { region } = store.state;
    const garden = gardenToGive(store.state.garden, from, withDiary);
    const photoIds = photoIdsIn(garden);
    const given = await collectPhotos(photoIds, photos);
    const page = pageWithGift(
      writeGift({
        id: createId(),
        to,
        from,
        words,
        garden,
        photos: given,
        ...(withRegion ? { region } : {}),
      }),
    );
    if (!page) {
      announce('Verschenken klappt nur mit der fertigen Beetzeit.html.');
      return;
    }
    downloadFile(`${fileNameOf(to ? `Garten für ${to}` : 'Garten zum Verschenken')}.html`, page, 'text/html');
    announce(
      Object.keys(given).length === photoIds.length
        ? 'Das Geschenk liegt bei deinen Downloads. Gib die Datei weiter, zum Beispiel auf einem Stick.'
        : 'Das Geschenk liegt bei deinen Downloads, aber nicht alle Fotos ließen sich lesen.',
    );
  };

  const give = async (): Promise<void> => {
    let wishes = NO_GIFT_WISHES;
    for (;;) {
      const { garden, region } = store.state;
      const result = await openGiftDialog({
        wishes,
        hasDiary: journalOf(garden).length + ownTasksOf(garden).length > 0,
        regionName: isLocal(region) ? region.name : undefined,
        noteCount: notesOf(garden).length,
      });
      if (!result) return;
      ({ wishes } = result);
      if (result.kind === 'give') {
        await save(wishes);
        return;
      }
      await openNotes();
    }
  };
  return () => void give();
}
