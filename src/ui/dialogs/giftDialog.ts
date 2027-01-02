import { MAX_GIFT_NAME, MAX_GIFT_WORDS } from '../../domain/gift';
import { button, h } from '../dom';
import { openDialog } from './dialog';
import { checkbox, choices, closeButton, dialogActions, dialogForm, field, submitButton } from './formParts';

/** Was beim Verschenken eingetragen wurde. */
export interface GiftWishes {
  readonly to: string;
  readonly from: string;
  readonly words: string;
  readonly withDiary: boolean;
  readonly withRegion: boolean;
}

export const NO_GIFT_WISHES: GiftWishes = {
  to: '',
  from: '',
  words: '',
  withDiary: false,
  withRegion: false,
};

interface GiftResult {
  /** Mit `notes` geht es erst zum Aufschreiben, danach hierher zurück. */
  readonly kind: 'give' | 'notes';
  readonly wishes: GiftWishes;
}

interface GiftOptions {
  readonly wishes: GiftWishes;
  readonly hasDiary: boolean;
  /** Fehlt, wenn keine Gegend gewählt ist. */
  readonly regionName: string | undefined;
  readonly noteCount: number;
}

/** Fragt nur, was auf die Karte soll. Alles darf leer bleiben. */
export function openGiftDialog(options: GiftOptions): Promise<GiftResult | undefined> {
  const { wishes, hasDiary, regionName, noteCount } = options;
  return openDialog<GiftResult>('Garten verschenken', (close) => {
    const to = lineInput(wishes.to, 'Zum Beispiel: Lena');
    const from = lineInput(wishes.from, 'Zum Beispiel: Oma');
    const words = h('textarea', { attributes: { rows: '4', maxlength: String(MAX_GIFT_WORDS) } });
    words.value = wishes.words;
    const diary = checkbox(wishes.withDiary);
    const region = checkbox(wishes.withRegion);
    const answer = (kind: GiftResult['kind']): void => {
      close({
        kind,
        wishes: {
          to: to.value.trim(),
          from: from.value.trim(),
          words: words.value.trim(),
          withDiary: diary.checked,
          withRegion: region.checked,
        },
      });
    };
    const extras = [
      ...(hasDiary ? [{ label: 'Tagebuch mit Fotos und eigene Aufgaben', input: diary }] : []),
      ...(regionName ? [{ label: `Meine Gegend: ${regionName}`, input: region }] : []),
    ];
    return [
      h(
        'p',
        {},
        'Du bekommst eine Datei, in der dein Garten und Beetzeit stecken. Wer sie am Computer öffnet, sieht ihn durchs ' +
          'Jahr wachsen und kann damit weitergärtnern. Dein eigener Garten bleibt, wie er ist.',
      ),
      dialogForm(
        () => {
          answer('give');
        },
        h('div', { class: 'field-row' }, field('Für wen?', to), field('Von wem?', from)),
        field('Ein paar Worte dazu', words),
        knowledge(noteCount, () => {
          answer('notes');
        }),
        extras.length > 0 && choices('Auch mitgeben? Ohne Häkchen bleibt es bei dir.', extras),
        dialogActions(closeButton('Abbrechen', close), submitButton('Geschenk speichern')),
      ),
    ];
  });
}

/** Was nur im Kopf ist, ginge beim Weitergeben verloren. */
function knowledge(noteCount: number, onWrite: () => void): HTMLElement {
  return h(
    'div',
    { class: 'note note-good' },
    h(
      'p',
      {},
      noteCount === 0
        ? 'Weißt du etwas über diesen Garten, das man ihm nicht ansieht? Schreib es auf, dann geht es mit.'
        : 'Was du über den Garten aufgeschrieben hast, geht mit.',
    ),
    button(noteCount === 0 ? 'Etwas aufschreiben' : 'Ansehen und ergänzen', 'plain-button spaced', onWrite),
  );
}

function lineInput(value: string, placeholder: string): HTMLInputElement {
  const input = h('input', {
    attributes: { type: 'text', maxlength: String(MAX_GIFT_NAME), placeholder, autocomplete: 'off' },
  });
  input.value = value;
  return input;
}
