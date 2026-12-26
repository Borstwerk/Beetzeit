import { dayOf, gardenDay } from '../../domain/calendar';
import { plantById } from '../../domain/catalog';
import type { LeftOutPlanting, NextYearPlan } from '../../domain/nextYear';
import { standsOn } from '../../domain/season';
import type { Bed, Garden, Planting } from '../../domain/types';
import { button, h } from '../dom';
import { bedPicture } from '../print/bedPicture';
import { openDialog } from './dialog';
import { dialogActions } from './formParts';
import { plantsText } from '../wording';
import { byPlant, listText, plantLine } from './planLines';

/** Im Hochsommer steht das meiste im Beet. */
const PICTURE_DAY = dayOf(1, 7);
const SIDE_BY_SIDE = { isNumbered: false, width: 85 };

/** Zeigt, was wohin wandert. Ergebnis: ob der Plan so angelegt werden soll. */
export async function openNextYearDialog(garden: Garden, plan: NextYearPlan): Promise<boolean> {
  const { year, plantings, staying, leftOut } = plan;
  const byDate = [...plantings].sort((a, b) => a.from - b.from);
  const answer = await openDialog<boolean>(`${year} planen`, (close) => {
    const accept = button('So anlegen', 'primary-button', () => {
      close(true);
    });
    accept.disabled = plantings.length === 0;
    // Töpfe bleiben, wie sie sind. Bilder davon würden nur ablenken.
    const changing = garden.beds.filter(
      ({ id, kind }) => kind !== 'pot' && plantings.some(({ bedId }) => bedId === id),
    );
    return [
      h(
        'p',
        // Sonst springt das Fenster gleich zu den Knöpfen am Ende.
        { class: 'dialog-start', attributes: { tabindex: '-1', autofocus: '' } },
        plantings.length > 0
          ? `Deine Pflanzen aus ${year - 1}, etwa zur gleichen Zeit wieder. Im Beet wechseln sie den Platz, damit sich der Boden erholt.`
          : `Aus ${year - 1} lässt sich nichts übernehmen.`,
      ),
      ...changing.map((bed) => comparison(bed, garden.plantings, plan)),
      h(
        'ul',
        { class: 'plan-list' },
        ...byPlant(byDate).map((same) => plantLine(same, placesOf(same, garden))),
      ),
      ...(staying.length > 0
        ? [h('p', {}, `Bleibt stehen: ${listText([...new Set(staying.map(nameOf))])}.`)]
        : []),
      ...(leftOut.length > 0 ? [leftOutSection(leftOut)] : []),
      h('p', { class: 'quiet' }, 'Du kannst danach alles einzeln ändern und freie Stellen füllen lassen.'),
      dialogActions(
        button('Abbrechen', 'plain-button', () => {
          close(false);
        }),
        accept,
      ),
    ];
  });
  return answer === true;
}

/** Dasselbe Beet in beiden Sommern nebeneinander. */
function comparison(bed: Bed, before: readonly Planting[], { year, plantings }: NextYearPlan): HTMLElement {
  const picture = (shownYear: number, all: readonly Planting[]): HTMLElement => {
    const day = gardenDay(shownYear, PICTURE_DAY);
    const own = all.filter((planting) => planting.bedId === bed.id);
    const names = [...new Set(own.filter((planting) => standsOn(planting, day)).map(nameOf))];
    const label = `Juli ${shownYear}: ${names.length > 0 ? listText(names) : 'leer'}`;
    return h(
      'figure',
      { attributes: { role: 'group', 'aria-label': label } },
      h('figcaption', {}, `Juli ${shownYear}`),
      bedPicture(bed, own, day, SIDE_BY_SIDE),
    );
  };
  return h(
    'section',
    {},
    h('h3', {}, bed.name),
    h(
      'div',
      { class: 'plan-comparison' },
      picture(year - 1, before),
      picture(year, [...before, ...plantings]),
    ),
  );
}

/** Nur bei mehreren Beeten ist die Frage nach dem Wohin offen. */
function placesOf(plantings: readonly Planting[], { beds }: Garden): string {
  if (beds.length < 2) return '';
  const names = beds.filter(({ id }) => plantings.some(({ bedId }) => bedId === id)).map(({ name }) => name);
  return ` (${listText(names)})`;
}

function leftOutSection(leftOut: readonly LeftOutPlanting[]): HTMLElement {
  const plantIds = [...new Set(leftOut.map(({ planting }) => planting.plantId))];
  return h(
    'section',
    {},
    h('h3', {}, 'Dafür ist kein guter Platz frei'),
    ...plantIds.map((plantId) => {
      const same = leftOut.filter(({ planting }) => planting.plantId === plantId);
      const count = same.reduce((sum, entry) => sum + entry.count, 0);
      return h(
        'p',
        { class: 'note note-bad' },
        h('strong', {}, `${plantById(plantId).name}, ${plantsText(count)}`),
        `: ${same[0]?.reason ?? ''}`,
      );
    }),
  );
}

function nameOf({ plantId }: Planting): string {
  return plantById(plantId).name;
}
