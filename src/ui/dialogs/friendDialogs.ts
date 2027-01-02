import { MAX_NICKNAME } from '../../domain/plantFriend';
import { button, h } from '../dom';
import { createReadAloud } from '../readAloud';
import { openDialog } from './dialog';
import { closeButton, dialogActions, dialogForm, field, problemLine, submitButton } from './formParts';

/** Fragt nach dem Namen. Leer heißt: Sie soll keinen mehr haben. */
export function openNicknameDialog(
  plantName: string,
  nickname: string | undefined,
): Promise<string | undefined> {
  return openDialog<string>('Wie soll sie heißen?', (close) => {
    const problem = problemLine();
    const input = h('input', {
      attributes: {
        type: 'text',
        value: nickname ?? '',
        maxlength: String(MAX_NICKNAME),
        placeholder: 'Zum Beispiel: Karl',
        autocomplete: 'off',
        autofocus: '',
      },
    });
    const save = (): void => {
      if (input.value.trim()) close(input.value);
      else problem.textContent = 'Denk dir einen Namen aus.';
    };
    const forget = button('Namen wegnehmen', 'plain-button danger', () => {
      close('');
    });
    return [
      dialogForm(
        save,
        field(`Name für: ${plantName}`, input),
        problem,
        dialogActions(
          nickname !== undefined && forget,
          closeButton('Abbrechen', close),
          submitButton('So heißt sie'),
        ),
      ),
    ];
  });
}

interface VisitOptions {
  readonly nickname: string;
  readonly story: readonly string[];
  readonly ideas: readonly string[];
}

/** Besuch bei einer Pflanze. Wer noch nicht lesen kann, lässt sie vorlesen. */
export async function openVisitDialog({
  nickname,
  story,
  ideas,
}: VisitOptions): Promise<'write' | undefined> {
  const readAloud = createReadAloud(() => readAloud.element.closest('dialog'));
  const answer = await openDialog<'write'>(`Besuch bei ${nickname}`, (close) => [
    h(
      'div',
      { class: 'visit', attributes: { tabindex: '-1', autofocus: '' } },
      ...story.map((sentence) => h('p', {}, sentence)),
    ),
    readAloud.element,
    ...(ideas.length > 0 ? [ideaSection(ideas)] : []),
    dialogActions(
      ideas.length > 0 &&
        button('Ins Tagebuch schreiben', 'plain-button', () => {
          close('write');
        }),
      button(`Tschüss, ${nickname}!`, 'primary-button', () => {
        close();
      }),
    ),
  ]);
  readAloud.stop();
  return answer;
}

function ideaSection(ideas: readonly string[]): HTMLElement {
  return h(
    'section',
    {},
    h('h3', {}, 'Das kannst du jetzt machen'),
    h('ul', { class: 'needs visit-ideas' }, ...ideas.map((idea) => h('li', {}, idea))),
  );
}
