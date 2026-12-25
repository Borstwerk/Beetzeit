import {
  BoxGeometry,
  CanvasTexture,
  Color,
  Group,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  PlaneGeometry,
  SRGBColorSpace,
} from 'three';
import type { SoilLayer } from '../domain/bedYear';
import { familyOf, plantById } from '../domain/catalog';
import type { RotationIssue } from '../domain/rotation';
import type { Area, Bed, Planting } from '../domain/types';
import { bedSlab } from './bedSlab';
import { CELL, groundRect, intersection } from './layout';

const LAYER_THICKNESS = 0.07;
const PIXELS_PER_CELL = 160;
/** Größere Bilder schaffen manche Handys nicht. */
const MAX_TEXTURE_WIDTH = 2048;
/**
 * Die Schichten werden flach von vorn gesehen. Gestreckte Schrift wirkt aus diesem Blickwinkel
 * wieder normal, wie bei Buchstaben auf der Fahrbahn.
 */
const TEXT_STRETCH = 2;
const FONT = '"Barlow Semi Condensed", sans-serif';
const WARNING = '#e0412b';
const CLEAR = '#2f9e5b';

interface Layer {
  readonly year: number;
  readonly group: Group;
  readonly top: MeshBasicMaterial;
  /** Zeichnet die Schicht neu, mit dieser Pflanzung obenauf. */
  readonly redraw: (topmost: Planting | undefined) => void;
}

/** Die Vorjahre als Erdschichten unter dem Beet. */
export class SoilMemory {
  readonly group = new Group();
  /** So weit muss das Beet steigen, damit alle Schichten darunter Platz haben. */
  readonly lift: number;

  private readonly layers: readonly Layer[];
  /** Abstand der Schichten: Tiefe Beete brauchen mehr, sonst verdecken sie einander. */
  private readonly spacing: number;
  private readonly columns = new Group();
  private amount = 0;
  private selection: { planting: Planting; issues: readonly RotationIssue[] } | undefined;

  constructor(
    private readonly bed: Bed,
    layers: readonly SoilLayer[],
  ) {
    this.spacing = 0.21 + bed.rows * CELL * 0.47;
    // Unter einem Topf gibt es nichts zu zeigen, er bleibt stehen.
    this.lift = bed.kind === 'pot' ? 0 : layers.length * this.spacing + 0.3;
    this.layers = layers.map((layer) => this.createLayer(layer));
    this.group.add(...this.layers.map((layer) => layer.group), this.columns);
    this.setAmount(0);
  }

  /** 0: alles liegt verborgen im Beet. 1: die Schichten sind ganz aufgefächert. */
  setAmount(amount: number): void {
    this.amount = amount;
    this.group.visible = amount > 0.002;
    this.layers.forEach((layer, index) => {
      layer.group.position.y = 0.05 + amount * (index * this.spacing + 0.1) + (1 - amount) * index * 0.08;
    });
    this.drawColumns();
  }

  select(planting: Planting | undefined, issues: readonly RotationIssue[]): void {
    this.selection = planting ? { planting, issues } : undefined;
    for (const layer of this.layers) {
      const issue = issues.find((candidate) => candidate.year === layer.year);
      layer.redraw(issue?.earlier);
      const isDimmed = issues.length > 0 && !issue;
      layer.top.color.set(isDimmed ? '#8d8a86' : '#ffffff');
    }
    this.drawColumns();
  }

  /** Verbindet die gewählte Pflanzung mit der Stelle in der Tiefe, um die es geht. */
  private drawColumns(): void {
    for (const child of [...this.columns.children]) {
      this.columns.remove(child);
      if (child instanceof Mesh) (child.geometry as BoxGeometry).dispose();
    }
    if (!this.selection || this.amount < 0.02) return;

    const { planting, issues } = this.selection;
    const bedBottom = this.lift * this.amount;
    if (issues.length === 0) {
      const lowest = this.layers[0];
      if (lowest) this.addColumn(planting.area, topOf(lowest), bedBottom, CLEAR);
      return;
    }
    for (const issue of issues) {
      const layer = this.layers.find((candidate) => candidate.year === issue.year);
      const area = intersection(planting.area, issue.earlier.area);
      if (!layer) continue;
      this.addColumn(area, topOf(layer), bedBottom, WARNING);
      this.addOutline(issue.earlier.area, topOf(layer));
    }
  }

  private addColumn(area: Area, bottom: number, top: number, color: string): void {
    const { centerX, centerZ, width, depth } = groundRect(this.bed, area);
    const height = Math.max(0.001, top - bottom);
    const column = new Mesh(
      new BoxGeometry(width - 0.02, height, depth - 0.02),
      new MeshBasicMaterial({ color, transparent: true, opacity: 0.55, depthWrite: false }),
    );
    column.position.set(centerX, bottom + height / 2, centerZ);
    this.columns.add(column);
  }

  /** Weißer Rahmen um die Stelle, die das Problem verursacht. */
  private addOutline(area: Area, height: number): void {
    const { centerX, centerZ, width, depth } = groundRect(this.bed, area);
    const material = new MeshBasicMaterial({ color: '#ffffff', toneMapped: false });
    const line = 0.018;
    const edges: [w: number, d: number, x: number, z: number][] = [
      [width, line, 0, -depth / 2],
      [width, line, 0, depth / 2],
      [line, depth, -width / 2, 0],
      [line, depth, width / 2, 0],
    ];
    for (const [w, d, x, z] of edges) {
      const edge = new Mesh(new BoxGeometry(w, 0.008, d), material);
      edge.position.set(centerX + x, height, centerZ + z);
      this.columns.add(edge);
    }
  }

  private createLayer({ year, plantings }: SoilLayer): Layer {
    const width = this.bed.cols * CELL;
    const depth = this.bed.rows * CELL;
    const side = new MeshStandardMaterial({ color: '#4d3626', roughness: 1 });
    // Ohne Licht und Schatten, damit Farben und Schrift überall gleich gut lesbar sind.
    const { texture, redraw } = this.createPlan(plantings);
    const top = new MeshBasicMaterial({ map: texture, toneMapped: false });
    const slab = new Mesh(bedSlab(this.bed, LAYER_THICKNESS), [top, side]);
    slab.position.y = -LAYER_THICKNESS / 2;

    const sign = yearSign(year);
    sign.position.set(-width / 2 - 0.27, 0.02, depth / 2 - 0.02);
    const group = new Group();
    group.add(slab, sign);
    return { year, group, top, redraw };
  }

  /** Zeichnet, was in einem Jahr wo stand. Farbe = Pflanzenfamilie. */
  private createPlan(plantings: readonly Planting[]): Pick<Layer, 'redraw'> & { texture: CanvasTexture } {
    const { cols, rows } = this.bed;
    const scale = Math.min(1, MAX_TEXTURE_WIDTH / (cols * PIXELS_PER_CELL));
    const canvas = document.createElement('canvas');
    canvas.width = Math.round(cols * PIXELS_PER_CELL * scale);
    canvas.height = Math.round(rows * PIXELS_PER_CELL * scale);
    const context = canvas.getContext('2d');
    const texture = toTexture(canvas);
    // Standen mehrere Pflanzen nacheinander auf einer Stelle, liegt die mit der längsten Standzeit oben.
    const byDuration = [...plantings].sort((a, b) => a.to - a.from - (b.to - b.from));
    const redraw = (topmost: Planting | undefined): void => {
      if (!context) return;
      context.setTransform(scale, 0, 0, scale, 0, 0);
      context.fillStyle = '#6b4c38';
      context.fillRect(0, 0, cols * PIXELS_PER_CELL, rows * PIXELS_PER_CELL);
      for (const planting of byDuration) drawPatch(context, planting);
      if (topmost) drawPatch(context, topmost);
      texture.needsUpdate = true;
    };
    redraw(undefined);
    return { texture, redraw };
  }
}

function topOf(layer: Layer): number {
  return layer.group.position.y + LAYER_THICKNESS / 2 + 0.004;
}

function drawPatch(context: CanvasRenderingContext2D, planting: Planting): void {
  const plant = plantById(planting.plantId);
  const gap = 7;
  const x = planting.area.x * PIXELS_PER_CELL + gap;
  const y = planting.area.y * PIXELS_PER_CELL + gap;
  const width = planting.area.w * PIXELS_PER_CELL - 2 * gap;
  const height = planting.area.h * PIXELS_PER_CELL - 2 * gap;

  context.fillStyle = familyOf(plant).color;
  context.beginPath();
  context.roundRect(x, y, width, height, 16);
  context.fill();

  context.save();
  context.translate(x + width / 2, y + height / 2);
  context.scale(1, TEXT_STRETCH);
  context.font = `600 54px ${FONT}`;
  context.textAlign = 'center';
  context.textBaseline = 'middle';
  context.fillStyle = readableInk(familyOf(plant).color);
  context.fillText(shortName(plant.name), 0, 3, width - 24);
  context.restore();
}

/** „Phacelia (für den Boden)“ → „Phacelia“ */
function shortName(name: string): string {
  return name.replace(/ \(.*\)$/, '');
}

function readableInk(background: string): string {
  const { r, g, b } = new Color(background);
  // Relative Helligkeit nach WCAG; die Farbwerte von three.js sind bereits linear.
  const luminance = 0.2126 * r + 0.7152 * g + 0.0722 * b;
  return luminance > 0.19 ? '#1d1712' : '#ffffff';
}

/** Emailleschild mit der Jahreszahl, wie die Nummern an Kleingartenparzellen. */
function yearSign(year: number): Mesh {
  const canvas = document.createElement('canvas');
  canvas.width = 320;
  canvas.height = 160;
  const context = canvas.getContext('2d');
  if (context) {
    context.fillStyle = '#0f4a38';
    context.beginPath();
    context.roundRect(0, 0, 320, 160, 26);
    context.fill();
    context.strokeStyle = '#ffffff';
    context.lineWidth = 7;
    context.beginPath();
    context.roundRect(13, 13, 294, 134, 17);
    context.stroke();
    context.fillStyle = '#ffffff';
    context.font = `600 112px ${FONT}`;
    context.textAlign = 'center';
    context.textBaseline = 'middle';
    context.fillText(String(year), 160, 88);
  }
  return new Mesh(
    new PlaneGeometry(0.42, 0.21),
    new MeshBasicMaterial({ map: toTexture(canvas), transparent: true, toneMapped: false }),
  );
}

function toTexture(canvas: HTMLCanvasElement): CanvasTexture {
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  texture.anisotropy = 8;
  return texture;
}
