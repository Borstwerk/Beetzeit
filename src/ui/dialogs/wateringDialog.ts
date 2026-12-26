import type { Bed } from '../../domain/types';
import type { WateringPlan } from '../../domain/watering';
import { button, h } from '../dom';
import { sourceList } from '../sources';
import { wateringTexts } from '../wateringText';
import { openDialog } from './dialog';
import { dialogActions } from './formParts';

const SOURCES = ['lwg-bewaesserung', 'lwg-biogarten', 'lwg-stadtgarten'];

/** Ob, wie oft und wie viel: ausgerechnet für dieses Beet an diesem Tag. */
export function openWateringDialog(bed: Bed, plan: WateringPlan): Promise<void> {
  const { check, rhythm, amount, how, stones, thirsty, frugal } = wateringTexts(plan, bed);
  return openDialog<undefined>(`Richtig gießen: ${bed.name}`, (close) => [
    section('Muss ich gießen?', h('p', { attributes: { tabindex: '-1', autofocus: '' } }, check)),
    section('Wie oft?', h('p', {}, rhythm)),
    ...(amount ? [section('Wie viel?', h('p', {}, amount))] : []),
    section('So geht’s', h('ol', { class: 'steps' }, ...how.map((step) => h('li', {}, step)))),
    ...(stones ? [h('p', { class: 'note' }, stones)] : []),
    ...(thirsty ? [h('p', { class: 'note note-good' }, thirsty)] : []),
    ...(frugal ? [h('p', { class: 'note note-good' }, frugal)] : []),
    h('div', {}, ...sourceList(SOURCES, '')),
    dialogActions(
      button('Alles klar', 'primary-button', () => {
        close();
      }),
    ),
  ]);
}

function section(title: string, ...content: readonly HTMLElement[]): HTMLElement {
  return h('section', {}, h('h3', {}, title), ...content);
}
