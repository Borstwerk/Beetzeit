import { describe, expect, it } from 'vitest';
import { FAMILIES, PLANTS, RELATIONS, VARIETIES, plantById } from '../src/domain/catalog';
import type { CatchUp } from '../src/domain/catchUp';
import { guideFor } from '../src/domain/guide';
import { WOODY_PLANTS } from '../src/domain/catalog/woodyPlants';
import { partnerAdvice } from '../src/domain/woodyPlants';
import type { WoodyKind } from '../src/domain/types';
import { handlingOf } from '../src/domain/catalog/handling';
import { DISHES } from '../src/domain/catalog/dishes';
import { KEEPING_ENTRIES, NO_JARS } from '../src/domain/catalog/keeping';
import { SIGNS } from '../src/domain/catalog/troubles';
import { absenceFor } from '../src/domain/absence';
import type { Visit } from '../src/domain/plantFriend';
import { GERMANY } from '../src/domain/region';
import { preparationsFor, TRIP_PROBLEM, WITHOUT_HELP } from '../src/ui/awayText';
import { visitIdeas, visitStory } from '../src/ui/visitText';
import { wateringTexts } from '../src/ui/wateringText';
import { catchUpAdvice, catchUpNote } from '../src/ui/catchUpText';
import { SEED_TEST } from '../src/ui/seedText';
import { aPlanting, BED, on } from './builders';

/** Wörter, die nur versteht, wer schon gärtnert. */
const JARGON =
  /eisheilig|gründüngung|vorkultur|nachkultur|dauerkultur|mischkultur|fruchtfolge|zehrer|stickstoff|nährstoff|nitrat|nematod|nützling|bestäuber|kohlhernie|braunfäule|rankhilfe|ranken|schießt|vorziehen|pikier|ausgeiz|lichtkeimer|dunkelkeimer|keimen|breitwürfig|anhäufeln|mulch|organisch|humus|überwinter|gewächse|blütler/i;

const today = on(10, 6);
const nextUp = aPlanting({ from: on(1, 7) });
const catchUps: readonly CatchUp[] = [
  { kind: 'start', from: today, until: today },
  { kind: 'start', from: today, until: on(30, 6), reward: { day: on(1, 9), kind: 'harvest' } },
  { kind: 'start', from: on(1, 8), until: on(1, 9), reward: { day: on(1, 10), kind: 'bloom' } },
  { kind: 'tooLate' },
  { kind: 'tooLate', nextUp },
  { kind: 'harvest', until: on(30, 6) },
  { kind: 'harvestOver' },
  { kind: 'care', until: on(1, 7) },
  { kind: 'clear' },
  { kind: 'clear', nextUp },
  { kind: 'clear', nextUp: aPlanting() },
];

const COVERED = (['fleece', 'coldFrame', 'greenhouse'] as const).map((cover) => ({
  kind: 'raised' as const,
  cover,
}));

const ABSENCE = absenceFor(
  { leave: on(20, 8), back: on(3, 9) },
  {
    garden: {
      beds: [BED, { ...BED, id: 'pot', kind: 'pot' }, { ...BED, id: 'glass', cover: 'greenhouse' }],
      plantings: [aPlanting(), aPlanting({ bedId: 'pot' }), aPlanting({ bedId: 'glass' })],
    },
    today,
    region: GERMANY,
  },
);

const LIVING = { daysHere: 3, siblings: 2, heightCm: 40 };
const VISITS: readonly Visit[] = [
  { kind: 'notYet', daysLeft: 3 },
  { kind: 'gone' },
  { kind: 'asleep', ...LIVING },
  { kind: 'awake', ...LIVING, mood: 'growing', daysToRipe: 5 },
  { kind: 'awake', ...LIVING, mood: 'ripe' },
  { kind: 'awake', ...LIVING, mood: 'fading' },
];

const WOODY_KINDS = Object.keys(WOODY_PLANTS) as WoodyKind[];

const texts = [
  SEED_TEST,
  ...VARIETIES.flatMap(({ name, about }) => [name, about]),
  ...WOODY_KINDS.flatMap((kind) => {
    const { hint, jobs } = WOODY_PLANTS[kind];
    const work = Object.values(jobs).flatMap(({ needs, steps, caution }) => [
      ...needs,
      ...steps,
      caution ?? '',
    ]);
    return [hint ?? '', partnerAdvice([], kind) ?? '', ...work];
  }),
  ...catchUps.flatMap((catchUp) => [catchUpNote(catchUp, today).text, catchUpAdvice(catchUp, today)]),
  ...PLANTS.flatMap(({ name, tip }) => [name, tip ?? '']),
  ...Object.values(FAMILIES).flatMap(({ name, breakText }) => [name, breakText]),
  ...PLANTS.map(({ id }) => handlingOf(id).support?.item ?? ''),
  ...RELATIONS.map(({ reason }) => reason),
  NO_JARS.text,
  ...WITHOUT_HELP,
  ...VISITS.flatMap((visit) => [
    ...visitStory(visit, 'Karl', plantById('tomate')),
    ...visitIdeas(visit, today),
  ]),
  ...Object.values(TRIP_PROBLEM),
  ...preparationsFor(ABSENCE).flatMap(({ title, text }) => [title, text]),
  ...KEEPING_ENTRIES.map(([, { text }]) => text),
  ...DISHES.flatMap(({ name, fromGarden, pantry, steps }) => [
    name,
    ...fromGarden.map((ingredient) => ingredient.name),
    ...pantry,
    ...steps,
  ]),
  // Das Fachwort steht nur in `alsoCalled`, als Suchwort für den Laden.
  ...SIGNS.flatMap(({ name, causes }) => [
    name,
    ...causes.flatMap((cause) => [
      cause.name,
      cause.clue,
      ...cause.now,
      ...cause.prevent,
      cause.caution ?? '',
    ]),
  ]),
  ...(['summer', 'mild', 'winter'] as const).flatMap((season) =>
    ([{ kind: 'ground' }, { kind: 'pot' }, ...COVERED] as const).flatMap((place) => {
      const plan = { season, litres: 30, isPlanted: true, thirsty: [], frugal: [] };
      const { check, rhythm, amount, how } = wateringTexts(plan, place);
      return [check, rhythm, amount ?? '', ...how];
    }),
  ),
  ...PLANTS.flatMap(({ id }) =>
    ([{ kind: 'ground' }, { kind: 'pot' }, ...COVERED] as const).flatMap((place) =>
      (['sow', 'plantOut', 'harvest', 'clear', 'cut', 'feed', 'protect'] as const).flatMap((kind) => {
        const plantings = [aPlanting({ plantId: id })] as const;
        const { needs, steps, caution } = guideFor({ kind, plantings }, place);
        return [...needs, ...steps, caution ?? ''];
      }),
    ),
  ),
];

describe('Texte zu Pflanzen, Nachbarn und Aufgaben', () => {
  it('kommen ohne Fachwörter aus', () => {
    expect(texts.filter((text) => JARGON.test(text))).toEqual([]);
  });

  it('sagen bei Verpasstem, was noch geht und was dabei herauskommt', () => {
    const advice = catchUps.map((catchUp) => catchUpAdvice(catchUp, today));
    expect(advice[0]).toContain('Das geht noch, aber nur heute.');
    expect(advice[1]).toContain('Das geht noch bis 30. Juni. Dann erntest du etwa ab 1. September.');
    expect(advice[2]).toContain('erst ab 1. August. Dann blüht es etwa ab 1. Oktober.');
    expect(advice[4]).toContain('Ab 1. Juli braucht Tomate den Platz');
  });
});
