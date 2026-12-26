import { yearOf } from '../domain/calendar';
import { seedPacketsOf, seedPlantsFor } from '../domain/seeds';
import type { SeedPacket } from '../domain/types';
import { openSeedListDialog, openSeedPacketDialog } from '../ui/dialogs/seedDialog';
import { today } from './clock';
import type { GardenEditor } from './gardenEditor';
import { createId } from './id';
import type { Store } from './state';

/** Zeigt den Vorrat an Samen. Ist er leer, geht es gleich mit der ersten Tüte los. */
export function createSeedKeeping(store: Store, editor: GardenEditor): () => void {
  const edit = async (packet?: SeedPacket): Promise<void> => {
    const result = await openSeedPacketDialog({
      id: packet?.id ?? createId(),
      ...(packet ? { packet } : {}),
      plants: seedPlantsFor(store.state.garden),
      currentYear: yearOf(today()),
    });
    if (result?.kind === 'save') editor.saveSeedPacket(result.packet);
    if (result?.kind === 'remove' && packet) editor.removeSeedPacket(packet);
  };

  /** Nach jeder Änderung geht es zurück in die Liste, bis sie jemand schließt. */
  const open = async (): Promise<void> => {
    if (seedPacketsOf(store.state.garden).length === 0) await edit();
    for (;;) {
      const packets = seedPacketsOf(store.state.garden);
      const result = packets.length > 0 ? await openSeedListDialog(packets, yearOf(today())) : undefined;
      if (!result) return;
      await edit(result.kind === 'edit' ? result.packet : undefined);
    }
  };

  return () => void open();
}
