import { formatDayIn, yearOf } from '../domain/calendar';
import { natureSeasonAt } from '../domain/region';
import { natureColor } from '../ui/natureColors';
import { downloadBlob } from './download';
import type { Announce } from './gardenEditor';
import { currentBed, type AppState, type Store } from './state';

/** So kräftig ist die Farbe der Jahreszeit im Hintergrund. */
const SEASON_TINT = 0.3;

/** Zeichnet das 3D-Bild und gibt eine Kopie davon zurück. Fehlt, solange es keines gibt. */
export type TakePicture = () => HTMLCanvasElement | undefined;

/** Speichert das 3D-Bild mit Name und Datum als Bilddatei. */
export function createPictureSaving(store: Store, takePicture: TakePicture, announce: Announce): () => void {
  return () => {
    const picture = takePicture();
    if (!picture) {
      announce('Das Bild ist noch nicht fertig. Versuch es gleich noch einmal.');
      return;
    }
    const { region, day } = store.state;
    const title = titleOf(store.state);
    captioned(picture, title, natureColor(natureSeasonAt(region, day).season)).toBlob((blob) => {
      if (!blob) {
        announce('Das Bild ließ sich nicht speichern.');
        return;
      }
      downloadBlob(`Beetzeit ${title.replace(/[\\/:*?"<>|]/g, '')}.png`, blob);
      announce('Bild gespeichert. Du findest es bei deinen Downloads.');
    }, 'image/png');
  };
}

function titleOf(state: AppState): string {
  const date = formatDayIn(state.day, yearOf(state.day));
  const place = state.view === 'site' ? 'Mein Garten' : currentBed(state).name;
  return `${place}, ${date} ${yearOf(state.day)}`;
}

/** Das 3D-Bild ist durchsichtig: Dahinter kommt die Farbe der Jahreszeit, darunter Name und Datum. */
function captioned(picture: HTMLCanvasElement, title: string, color: string): HTMLCanvasElement {
  const { width } = picture;
  const textSize = Math.round(Math.max(width, picture.height) / 30);
  const card = document.createElement('canvas');
  card.width = width;
  card.height = picture.height + 2 * textSize;
  const context = card.getContext('2d');
  if (!context) return card;
  context.fillStyle = '#fff';
  context.fillRect(0, 0, width, card.height);
  context.globalAlpha = SEASON_TINT;
  context.fillStyle = color;
  context.fillRect(0, 0, width, card.height);
  context.globalAlpha = 1;
  context.drawImage(picture, 0, 0);
  context.font = `700 ${textSize}px Gabarito, sans-serif`;
  context.fillStyle = '#14281f';
  context.fillText(title, textSize, card.height - textSize, width - 2 * textSize);
  return card;
}
