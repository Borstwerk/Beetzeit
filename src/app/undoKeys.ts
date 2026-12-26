import type { GardenEditor } from './gardenEditor';

/** Strg+Z nimmt zurück, Strg+Y und Strg+Umschalt+Z wiederholen. In Textfeldern macht das der Browser. */
export function connectUndoKeys(editor: GardenEditor): void {
  document.addEventListener('keydown', (event) => {
    const isTyping = event.target instanceof HTMLInputElement && event.target.type !== 'range';
    if (!(event.ctrlKey || event.metaKey) || isTyping || document.querySelector('dialog[open]')) return;
    const key = event.key.toLowerCase();
    if (key !== 'z' && key !== 'y') return;
    event.preventDefault();
    if (key === 'y' || event.shiftKey) editor.redo();
    else editor.undo();
  });
}
