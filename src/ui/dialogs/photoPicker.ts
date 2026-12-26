import type { JournalEntry } from '../../domain/types';
import { button, h } from '../dom';

export interface PhotoAccess {
  readonly loadPhoto: (id: string) => Promise<string | undefined>;
  /** Macht aus einer Bilddatei ein kleines Foto. `undefined`, wenn sie sich nicht lesen lässt. */
  readonly importPhoto: (file: File) => Promise<string | undefined>;
  readonly createId: () => string;
}

const UNREADABLE_PHOTO =
  'Dieses Bild kann dein Browser nicht lesen. Speichere es als JPG oder PNG und versuch es noch einmal.';

interface PhotoPicker {
  readonly element: HTMLElement;
  readonly added: ReadonlyMap<string, string>;
  readonly ids: () => string[];
}

/** Fotos zum Eintrag: aussuchen, ansehen und wieder weglassen. */
export function createPhotoPicker(
  { photoIds = [] }: Pick<JournalEntry, 'photoIds'>,
  { loadPhoto, importPhoto, createId }: PhotoAccess,
  report: (problem: string) => void,
): PhotoPicker {
  const added = new Map<string, string>();
  const input = h('input', { attributes: { type: 'file', accept: 'image/*', multiple: '' } });
  input.hidden = true;
  const thumbnails = h('ul', { class: 'photo-list' });
  const pick = button('Fotos aussuchen', 'plain-button', () => {
    input.click();
  });
  const show = (id: string, photo?: string): void => {
    const image = photoElement('Foto zum Eintrag', photo ?? loadPhoto(id));
    const item = h('li', {}, image);
    item.dataset.photoId = id;
    item.append(
      button('Weglassen', 'plain-button', () => {
        added.delete(id);
        item.remove();
        pick.focus();
      }),
    );
    thumbnails.append(item);
  };
  for (const id of photoIds) show(id);

  const addFiles = async (files: readonly File[]): Promise<void> => {
    report('');
    pick.disabled = true;
    // Nacheinander: Viele große Fotos zugleich wären zu viel für ein schwaches Gerät.
    for (const file of files) {
      const photo = await importPhoto(file);
      if (!photo) {
        report(UNREADABLE_PHOTO);
        continue;
      }
      const id = createId();
      added.set(id, photo);
      show(id, photo);
    }
    pick.disabled = false;
  };
  input.addEventListener('change', () => {
    const files = [...(input.files ?? [])];
    // Sonst ließe sich dasselbe Bild nach dem Weglassen nicht noch einmal wählen.
    input.value = '';
    void addFiles(files);
  });
  return {
    element: h('div', { class: 'photo-picker' }, thumbnails, pick, input),
    added,
    ids: () =>
      [...thumbnails.children].flatMap((item) =>
        item instanceof HTMLElement && item.dataset.photoId ? [item.dataset.photoId] : [],
      ),
  };
}

/** Bild, das erscheint, sobald es geladen ist. */
export function photoElement(
  description: string,
  photo: string | Promise<string | undefined>,
): HTMLImageElement {
  const image = h('img', { attributes: { alt: description } });
  void Promise.resolve(photo).then((data) => {
    if (data) image.src = data;
    else image.alt = 'Dieses Foto fehlt in diesem Browser.';
  });
  return image;
}
