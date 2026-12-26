import type { SeedLife } from '../types';

const KEEPS = 'ucanr-samen';
const KEEPS_VEGETABLES = 'gartenfreunde-samen';

function lasting(from: number, to: number, plantIds: string, source = KEEPS): [string, SeedLife][] {
  return plantIds.split(' ').map((id) => [id, { years: [from, to], source }]);
}

/**
 * Wie viele Jahre Samen trocken und kühl gelagert halten: vom kürzesten bis zum längsten Wert der Quelle.
 * Wer hier fehlt, zu dem gibt es keine Angabe. Sorten einer Art teilen sich deren Wert.
 */
export const SEED_LIFE: ReadonlyMap<string, SeedLife> = new Map([
  ...lasting(1, 1, 'sommeraster'),
  ...lasting(1, 2, 'gemuesezwiebel fruehlingszwiebel fenchel gewuerzfenchel kuemmel haferwurzel'),
  ...lasting(1, 2, 'strohblume'),
  ...lasting(1, 3, 'schnittlauch pastinake mais'),
  ...lasting(1, 4, 'petersilie wurzelpetersilie dill koriander kerbel thymian majoran'),
  ...lasting(1, 4, 'bohnenkraut bergbohnenkraut ysop borretsch'),
  ...lasting(1, 5, 'spinat artischocke'),
  ...lasting(1, 6, 'kopfsalat eisbergsalat romanasalat eichblattsalat lollo_rosso pfluecksalat'),
  ...lasting(2, 2, 'anis'),
  ...lasting(2, 3, 'lauch'),
  ...lasting(2, 3, 'feldsalat schwarzwurzel', KEEPS_VEGETABLES),
  ...lasting(2, 4, 'buschbohne stangenbohne feuerbohne limabohne erbse zuckererbse'),
  ...lasting(2, 5, 'paprika chili brokkoli mangold rote_bete tagetes zinnie'),
  ...lasting(2, 6, 'zucchini patisson rucola'),
  ...lasting(3, 3, 'pak_choi asiasalat chinakohl'),
  ...lasting(3, 4, 'moehre'),
  ...lasting(3, 5, 'weisskohl rotkohl spitzkohl wirsing rosenkohl gruenkohl palmkohl kohlrabi steckruebe'),
  ...lasting(3, 5, 'sellerie stangensellerie schnittsellerie basilikum'),
  ...lasting(3, 5, 'sonnenblume kosmee lupine loewenmaul sommerportulak'),
  ...lasting(3, 6, 'gurke melone'),
  ...lasting(3, 7, 'tomate cocktailtomate kapuzinerkresse'),
  ...lasting(4, 4, 'gelbsenf kamille sonnenhut'),
  ...lasting(4, 5, 'aubergine wassermelone blumenkohl radieschen rettich oelrettich'),
  ...lasting(4, 5, 'mairuebe herbstruebe teltower_ruebchen ruebstiel'),
  ...lasting(4, 5, 'radicchio chicoree zuckerhut gemueseamarant'),
  ...lasting(4, 6, 'kuerbis hokkaido butternut ringelblume'),
  ...lasting(5, 5, 'endivie gartenkresse'),
]);
