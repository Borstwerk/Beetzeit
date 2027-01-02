import { CanvasTexture, Mesh, MeshBasicMaterial, PlaneGeometry, SRGBColorSpace } from 'three';

export const SIGN_FONT = 'Gabarito, sans-serif';

interface SignColors {
  readonly plate: string;
  readonly ink: string;
}

export const GREEN_SIGN: SignColors = { plate: '#1d5a3f', ink: '#ffffff' };
export const YELLOW_SIGN: SignColors = { plate: '#f4b62c', ink: '#17231d' };

const PIXELS_HIGH = 160;
const PADDING = 46;

/** Rundes Schild mit einem Namen oder einer Jahreszahl. So breit wie sein Text, höchstens `maxWidth` Meter. */
export function createSign(
  text: string,
  height: number,
  { plate, ink }: SignColors = GREEN_SIGN,
  maxWidth = Infinity,
): Mesh<PlaneGeometry, MeshBasicMaterial> {
  const canvas = document.createElement('canvas');
  const context = canvas.getContext('2d');
  const font = `700 104px ${SIGN_FONT}`;
  if (context) context.font = font;
  const wanted = (context?.measureText(text).width ?? 0) + 2 * PADDING;
  const width = Math.round(Math.min(Math.max(wanted, PIXELS_HIGH), (maxWidth / height) * PIXELS_HIGH));
  canvas.width = width;
  canvas.height = PIXELS_HIGH;
  if (context) {
    context.fillStyle = plate;
    context.beginPath();
    context.roundRect(0, 0, width, PIXELS_HIGH, PIXELS_HIGH / 2);
    context.fill();
    context.fillStyle = ink;
    // Eine neue Größe setzt die Zeichenfläche samt Schrift zurück.
    context.font = font;
    context.textAlign = 'center';
    context.textBaseline = 'middle';
    context.fillText(text, width / 2, PIXELS_HIGH / 2 + 6, width - 2 * PADDING);
  }
  return new Mesh(
    new PlaneGeometry((width / PIXELS_HIGH) * height, height),
    new MeshBasicMaterial({ map: toTexture(canvas), transparent: true, toneMapped: false }),
  );
}

export function toTexture(canvas: HTMLCanvasElement): CanvasTexture {
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  texture.anisotropy = 8;
  return texture;
}
