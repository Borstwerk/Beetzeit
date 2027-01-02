import type { PanelActions } from '../ui/panel/panel';
import type { GardenEditor } from './gardenEditor';
import type { GardenMenuFlows } from './gardenMenu';
import { createGiving } from './giving';
import { createNoteKeeping } from './noteKeeping';
import type { Store } from './state';
import { createUnwrapping, type UnwrappingNeeds } from './unwrapping';

interface PassingOn {
  readonly menu: Pick<GardenMenuFlows, 'openNotes' | 'give' | 'unwrapAgain'>;
  readonly panelActions: Pick<PanelActions, 'onGive' | 'onOpenNotes'>;
  readonly welcome: () => void;
}

/** Was den Garten überdauert: Wissen festhalten, den Garten verschenken und einen geschenkten auspacken. */
export function createPassingOn(
  store: Store,
  editor: GardenEditor,
  { photos, presenting, announce }: Omit<UnwrappingNeeds, 'openNotes'>,
): PassingOn {
  const openNotes = createNoteKeeping(store, editor);
  const give = createGiving(store, photos, openNotes, announce);
  const unwrapping = createUnwrapping(store, { photos, presenting, openNotes, announce });
  return {
    menu: { openNotes, give, unwrapAgain: unwrapping.again },
    panelActions: { onGive: give, onOpenNotes: () => void openNotes() },
    welcome: unwrapping.welcome,
  };
}
