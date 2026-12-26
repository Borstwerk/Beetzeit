import { formatMonths } from '../../domain/calendar';
import { IDEA_GROUPS, type BedIdea } from '../../domain/catalog/bedIdeas';
import { HARVEST_SEASONS, type HarvestSeasonId } from '../../domain/harvestSeasons';
import type { Plant } from '../../domain/types';
import { button, h, nextPaint } from '../dom';
import { checkbox, closeButton, dialogActions, field, selectOf, submitButton } from './formParts';
import { chipGroups, chipSearch, plantChip } from './plantChips';

export interface PlanWishes {
  readonly plantIds: readonly string[];
  readonly fillGaps: boolean;
  /** Dann soll die Ernte beginnen. Fehlt, wenn es egal ist. */
  readonly season?: HarvestSeasonId | undefined;
}

interface WishStepOptions {
  /** Alles, was zur Wahl steht. */
  readonly plants: readonly Plant[];
  readonly wishes: PlanWishes;
  /** Wird die Pflanze in diesem Beet und Jahr zu dieser Zeit reif? */
  readonly ripensIn: (plant: Plant, season: HarvestSeasonId) => boolean;
  readonly onCancel: () => void;
  readonly onDone: (wishes: PlanWishes) => void;
}

/** Fragt, was wachsen und wann geerntet werden soll. */
export function wishStep({ plants, wishes, ripensIn, onCancel, onDone }: WishStepOptions): HTMLElement[] {
  const submit = submitButton('Plan vorschlagen');
  const status = h('p', { class: 'quiet', attributes: { role: 'status' } });
  const chips = plants.map((plant) => plantChip(plant, wishes.plantIds.includes(plant.id)));
  const groups = chipGroups(chips);
  const search = chipSearch(chips, groups);
  const season = seasonSelect(plants, ripensIn, wishes.season);
  const gaps = checkbox(wishes.fillGaps);

  const chosen = (): PlanWishes => ({
    // Was zur gewählten Zeit nicht reif wird, ist ausgeblendet und zählt nicht, bleibt aber angekreuzt.
    plantIds: chips.filter((chip) => chip.input.checked && chip.isOffered).map(({ plant }) => plant.id),
    fillGaps: gaps.checked,
    season: season.chosen(),
  });
  const showChoice = (): void => {
    const { plantIds, fillGaps } = chosen();
    submit.disabled = plantIds.length === 0 && !fillGaps;
    const names = chips.filter(({ plant }) => plantIds.includes(plant.id)).map(({ plant }) => plant.name);
    status.textContent = names.join(', ') || 'Noch nichts gewählt.';
  };
  const showSeason = (): void => {
    const wanted = season.chosen();
    for (const chip of chips) chip.isOffered = !wanted || ripensIn(chip.plant, wanted);
    season.hint.hidden = !wanted;
    search.refresh();
    showChoice();
  };
  const ideas = ideaSection(season.isPossible, (idea) => {
    for (const { plant, input } of chips) input.checked = idea.plantIds.includes(plant.id);
    season.select.value = idea.season ?? '';
    showSeason();
  });
  for (const input of [gaps, ...chips.map((chip) => chip.input)])
    input.addEventListener('change', showChoice);
  season.select.addEventListener('change', showSeason);
  showSeason();

  const form = h(
    'form',
    { class: 'form', attributes: { method: 'dialog' } },
    h('p', {}, 'Was isst du gern? Beetzeit sucht für alles den passenden Platz und die richtige Zeit.'),
    ideas,
    field('Wann möchtest du ernten?', season.select, season.hint),
    search.element,
    h('div', { class: 'chip-groups' }, ...groups),
    status,
    h('label', { class: 'check' }, gaps, 'Lücken mit Salat, Spinat und Pflanzen für den Boden füllen'),
    dialogActions(closeButton('Abbrechen', onCancel), submit),
  );
  onPatientSubmit(form, submit, () => {
    onDone(chosen());
  });
  return [form];
}

/** Große Beete brauchen auf langsamen Rechnern einige Sekunden, und so lange steht die Seite still. */
function onPatientSubmit(form: HTMLFormElement, submit: HTMLButtonElement, onSubmit: () => void): void {
  form.addEventListener('submit', (event) => {
    event.preventDefault();
    submit.disabled = true;
    submit.textContent = 'Beetzeit plant …';
    void nextPaint().then(() => {
      if (form.isConnected) onSubmit();
    });
  });
}

interface SeasonSelect {
  readonly select: HTMLSelectElement;
  readonly hint: HTMLElement;
  readonly chosen: () => HarvestSeasonId | undefined;
  readonly isPossible: (season: HarvestSeasonId) => boolean;
}

/** Zeiten, für die es in diesem Jahr zu spät ist, stehen nicht mehr zur Wahl. */
function seasonSelect(
  plants: readonly Plant[],
  ripensIn: WishStepOptions['ripensIn'],
  wanted: HarvestSeasonId | undefined,
): SeasonSelect {
  const possible = HARVEST_SEASONS.filter(({ id }) => plants.some((plant) => ripensIn(plant, id)));
  const select = selectOf(
    [
      { value: '', label: 'Egal, das ganze Jahr über' },
      ...possible.map(({ id, name, months }) => ({
        value: id,
        label: `Im ${name} (${formatMonths(months)})`,
      })),
    ],
    '',
  );
  const find = (id: string | undefined): HarvestSeasonId | undefined =>
    possible.find((season) => season.id === id)?.id;
  select.value = find(wanted) ?? '';
  return {
    select,
    hint: h(
      'span',
      { class: 'quiet' },
      'Unten steht nur noch, was dann reif wird. Mehrjähriges wie Erdbeeren fehlt, denn es belegt den Platz auf Dauer.',
    ),
    chosen: () => find(select.value),
    isPossible: (id) => find(id) !== undefined,
  };
}

/** Fertige Zusammenstellungen. Ein Tipp ersetzt die Auswahl, ändern lässt sie sich danach trotzdem. */
function ideaSection(
  isPossible: (season: HarvestSeasonId) => boolean,
  onChoose: (idea: BedIdea) => void,
): HTMLElement {
  const card = (idea: BedIdea): HTMLElement => {
    const element = button('', 'idea', () => {
      onChoose(idea);
      // Zugeklappt ist auch auf dem Handy zu sehen, was jetzt gewählt ist.
      section.open = false;
    });
    element.append(h('strong', {}, idea.name), h('span', { class: 'quiet' }, idea.about));
    return element;
  };
  const groups = IDEA_GROUPS.map(({ title, ideas }) => {
    const offered = ideas.filter(({ season }) => !season || isPossible(season));
    return h(
      'section',
      { class: 'idea-group' },
      h('h3', {}, title),
      h('div', { class: 'ideas' }, ...offered.map(card)),
    );
  });
  const section = h(
    'details',
    { class: 'more-fields' },
    h('summary', {}, 'Keine Idee? Such dir eine aus'),
    h('p', { class: 'quiet' }, 'Hast du mehrere Beete? Nimm für jedes eine andere Erntezeit.'),
    ...groups,
  );
  return section;
}
