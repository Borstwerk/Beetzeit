import { formatDay, yearOf } from '../../domain/calendar';
import { familyOf, plantById } from '../../domain/catalog';
import { harvestIn, latestFirst } from '../../domain/journal';
import type { Bed, JournalEntry } from '../../domain/types';
import { button, h, swatch } from '../dom';
import { harvestText } from '../wording';
import { openDialog } from './dialog';
import { photoElement } from './entryDialog';

export type JournalDialogResult =
  { readonly kind: 'write' } | { readonly kind: 'edit'; readonly entry: JournalEntry };

export interface JournalDialogOptions {
  readonly entries: readonly JournalEntry[];
  readonly beds: readonly Bed[];
  readonly loadPhoto: (id: string) => Promise<string | undefined>;
}

/** Alles, was je aufgeschrieben wurde, nach Jahren. Darüber steht, was das Jahr gebracht hat. */
export function openJournalDialog(options: JournalDialogOptions): Promise<JournalDialogResult | undefined> {
  const { entries } = options;
  return openDialog<JournalDialogResult>('Tagebuch', (close) => {
    const years = [...new Set(latestFirst(entries).map(({ day }) => yearOf(day)))];
    const write = button('Etwas aufschreiben', 'primary-button', () => {
      close({ kind: 'write' });
    });
    return [
      h('div', { class: 'button-row journal-start' }, write),
      ...(years.length === 0
        ? [h('p', {}, 'Noch steht hier nichts. Schreib auf, was du erlebt oder geerntet hast.')]
        : []),
      ...years.map((year) =>
        h(
          'section',
          { class: 'journal-year' },
          h('h3', {}, String(year)),
          harvestSummary(entries, year),
          h(
            'ul',
            { class: 'journal' },
            ...latestFirst(entries)
              .filter(({ day }) => yearOf(day) === year)
              .map((entry) =>
                entryItem(entry, options, () => {
                  close({ kind: 'edit', entry });
                }),
              ),
          ),
        ),
      ),
      h(
        'div',
        { class: 'dialog-actions' },
        button('Schließen', 'plain-button', () => {
          close();
        }),
      ),
    ];
  });
}

function harvestSummary(entries: readonly JournalEntry[], year: number): HTMLElement | null {
  const harvests = harvestIn(entries, year);
  if (harvests.length === 0) return null;
  return h(
    'div',
    { class: 'note note-good' },
    h('strong', {}, 'Geerntet'),
    h(
      'ul',
      { class: 'harvest-list' },
      ...harvests.map(({ plantId, harvests: amounts }) => {
        const plant = plantById(plantId);
        return h(
          'li',
          {},
          swatch(familyOf(plant).color),
          `${plant.name}: ${amounts.map(harvestText).join(' und ')}`,
        );
      }),
    ),
  );
}

function entryItem(
  { day, text, plantId, bedId, harvest, photoIds }: JournalEntry,
  { beds, loadPhoto }: JournalDialogOptions,
  onEdit: () => void,
): HTMLElement {
  const bed = beds.length > 1 ? beds.find(({ id }) => id === bedId) : undefined;
  const name = plantId && plantById(plantId).name;
  const title = [formatDay(day), name, bed?.name].filter(Boolean).join(', ');
  const edit = button('Ändern', 'plain-button', onEdit);
  edit.setAttribute('aria-label', `Eintrag vom ${title} ändern`);
  return h(
    'li',
    {},
    h('div', { class: 'journal-head' }, h('strong', {}, title), edit),
    harvest && h('p', {}, `Geerntet: ${harvestText(harvest)}`),
    text && h('p', { class: 'journal-text' }, text),
    photoIds &&
      h(
        'div',
        { class: 'journal-photos' },
        ...photoIds.map((id) => photoElement(`Foto vom ${title}`, loadPhoto(id))),
      ),
  );
}
