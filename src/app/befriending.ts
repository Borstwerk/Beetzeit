import { yearOf } from '../domain/calendar';
import { plantById } from '../domain/catalog';
import { isFriend, visitOn, withNickname, type PlantFriend } from '../domain/plantFriend';
import { regionInYear } from '../domain/seasonReports';
import type { Planting } from '../domain/types';
import { openNicknameDialog, openVisitDialog } from '../ui/dialogs/friendDialogs';
import type { PanelActions } from '../ui/panel/panel';
import { visitIdeas, visitStory } from '../ui/visitText';
import { today } from './clock';
import type { GardenEditor } from './gardenEditor';
import type { Store } from './state';

/** Eine Pflanze bekommt einen Namen, und man besucht sie. */
export function createBefriending(
  store: Store,
  editor: GardenEditor,
  writeEntry: PanelActions['onWriteEntry'],
): Pick<PanelActions, 'onName' | 'onVisit'> {
  /** Besucht wird immer heute, auch wenn das Bild gerade einen anderen Tag zeigt. */
  const visit = async (friend: PlantFriend): Promise<void> => {
    store.update({ isPlaying: false });
    const { region, reports } = store.state;
    const now = today();
    const found = visitOn(friend, now, regionInYear(region, reports, yearOf(now)));
    const answer = await openVisitDialog({
      nickname: friend.nickname,
      story: visitStory(found, friend.nickname, plantById(friend.plantId)),
      ideas: visitIdeas(found, now),
    });
    if (answer === 'write') writeEntry(friend);
  };

  const name = async (planting: Planting): Promise<void> => {
    const wanted = await openNicknameDialog(plantById(planting.plantId).name, planting.nickname);
    if (wanted === undefined) return;
    const named = withNickname(planting, wanted);
    const isNew = !isFriend(planting);
    if (editor.changePlanting(named) && isNew && isFriend(named)) await visit(named);
  };

  return {
    onName: (planting) => void name(planting),
    onVisit: (friend) => void visit(friend),
  };
}
