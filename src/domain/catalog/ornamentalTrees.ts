import { dayOf } from '../calendar';
import type { OrnamentalTreeKind } from '../types';
import type { WoodyPlant } from './woodyPlant';

/** Bäume ohne Ernte. Arbeiten stehen nur da, wo eine Quelle sie nennt, siehe docs/PFLANZENDATEN.md. */
export const ORNAMENTAL_TREES: Readonly<Record<OrnamentalTreeKind, WoodyPlant>> = {
  corkscrewWillow: {
    name: 'Korkenzieherweide',
    many: 'Korkenzieherweiden',
    blossom: { start: dayOf(20, 3), days: 25 },
    jobs: {
      cut: {
        start: dayOf(1, 2),
        days: 27,
        needs: ['eine scharfe Gartenschere und für dicke Äste eine Säge'],
        steps: [
          'Das ist nur alle drei bis fünf Jahre nötig. Ist der Baum noch schön locker, hak die Aufgabe einfach ab.',
          'Nimm dir einen Tag ohne Frost.',
          'Schneide zuerst heraus, was tot ist oder sich mit anderen Ästen kreuzt.',
          'Säge dann etwa jeden dritten Ast ganz unten ab, und zwar die ältesten. So kommt wieder Licht in die Mitte.',
          'Kürze, was zu weit heraussteht, bis knapp über eine Knospe.',
        ],
        caution:
          'Werde bis Ende Februar fertig. Danach brüten Vögel, und kräftig zurückschneiden ist bis Ende September verboten.',
        sources: ['gartenjournal-korkenzieherweide', 'bnatschg-39'],
      },
    },
    hint: 'Ihre Wurzeln suchen Wasser und können Rohre und Mauern in der Nähe beschädigen.',
  },
  weepingWillow: {
    name: 'Trauerweide',
    many: 'Trauerweiden',
    jobs: {},
    hint: 'Jedes Jahr schneiden musst du sie nicht. Stört ein dicker Ast, nimm ihn zwischen Oktober und Ende Februar weg.',
  },
  birch: {
    name: 'Birke',
    many: 'Birken',
    jobs: {},
    hint: 'Schneide sie nicht im zeitigen Frühling. Dann tropft lange Saft aus den Schnitten.',
  },
  conifer: {
    name: 'Nadelbaum',
    many: 'Nadelbäume',
    jobs: {},
    hint: 'Er behält seine Nadeln und wirft auch im Winter Schatten.',
  },
};
