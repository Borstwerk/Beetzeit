import { button, h } from '../dom';
import { openDialog } from './dialog';
import { dialogActions } from './formParts';

const TERMS_URL = 'https://open-meteo.com/en/terms';

/** Sagt vorher, was dafür nach draußen geht. Ergebnis ist `true`, wenn das in Ordnung ist. */
export async function askForWeather(regionName: string): Promise<boolean> {
  const answer = await openDialog<boolean>('Vor Frost warnen lassen?', (close) => [
    h(
      'p',
      {},
      'Beetzeit schaut dann beim Öffnen nach dem Wetter. Es warnt dich, wenn es nachts zu kalt für deine Pflanzen wird, und sagt dir, wenn der Regen das Gießen übernimmt.',
    ),
    h('h3', {}, 'Was dafür ins Internet geht'),
    h(
      'p',
      {},
      `Das Wetter kommt von Open-Meteo. Der Dienst erfährt ungefähr, wo dein Garten liegt: die Gegend um ${regionName}, auf rund zehn Kilometer gerundet. Wie bei jeder Internetseite sieht er auch die Adresse deines Anschlusses. `,
      h(
        'a',
        { attributes: { href: TERMS_URL, target: '_blank', rel: 'noopener' } },
        'Laut Open-Meteo werden Abrufe nach 90 Tagen gelöscht.',
      ),
    ),
    h(
      'p',
      {},
      'Von deinen Beeten und Pflanzen geht nichts hinaus. Du kannst es jederzeit wieder ausschalten.',
    ),
    dialogActions(
      button('Lieber nicht', 'plain-button', () => {
        close(false);
      }),
      button('Einschalten', 'primary-button', () => {
        close(true);
      }),
    ),
  ]);
  return answer === true;
}
