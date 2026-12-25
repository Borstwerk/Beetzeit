import { readSetting, writeSetting } from './browserStorage';

const KEY = 'beetzeit.leben';
const OFF = 'aus';

/** Sollen Insekten, Laub und Schnee zu sehen sein? Solange niemand etwas anderes sagt: ja. */
export function loadShowsLife(): boolean {
  return readSetting(KEY) !== OFF;
}

export function saveShowsLife(showsLife: boolean): void {
  writeSetting(KEY, showsLife ? undefined : OFF);
}
