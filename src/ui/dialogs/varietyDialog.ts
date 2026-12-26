import { kindOf, plantById, varietyById } from '../../domain/catalog';
import type { Plant } from '../../domain/types';
import { button, h } from '../dom';
import { openDialog } from './dialog';
import { closeButton, dialogActions } from './formParts';

/** Lässt eine Sorte wählen. Das Ergebnis ist ihre Kennung. */
export function openVarietyDialog(choice: readonly Plant[], chosenId: string): Promise<string | undefined> {
  return openDialog<string>('Sorte wählen', (close) => [
    h('p', {}, 'Du weißt sie nicht? Dann lass es, wie es ist. Beetzeit rechnet auch ohne Sorte.'),
    h(
      'ul',
      { class: 'bed-list' },
      ...choice.map((plant) => varietyItem(plant, plant.id === chosenId, close)),
    ),
    dialogActions(closeButton('Schließen', close)),
  ]);
}

function varietyItem(plant: Plant, isChosen: boolean, onChoose: (plantId: string) => void): HTMLElement {
  const isPlain = kindOf(plant) === plant.id;
  const name = isPlain ? 'Keine bestimmte Sorte' : plant.name;
  const choose = button(isChosen ? 'Gewählt' : 'Nehmen', 'plain-button', () => {
    onChoose(plant.id);
  });
  choose.disabled = isChosen;
  choose.setAttribute('aria-label', isChosen ? `${name} ist gewählt` : `${name} nehmen`);
  return h(
    'li',
    {},
    h(
      'span',
      {},
      h('strong', {}, name),
      h('span', { class: 'quiet' }, isPlain ? `Einfach ${plant.name}` : aboutText(plant)),
    ),
    choose,
  );
}

function aboutText(plant: Plant): string {
  const ownText = `Von dir angelegt, ähnlich wie ${plantById(kindOf(plant)).name}`;
  return varietyById(plant.id)?.about ?? ownText;
}
