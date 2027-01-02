import { Group, Vector3 } from 'three';
import type { BedGroup } from '../domain/bedGroup';
import { soilCells } from '../domain/bedShape';
import type { BedYear } from '../domain/bedYear';
import { dayOfYear } from '../domain/calendar';
import { plantById } from '../domain/catalog';
import type { GardenLayout } from '../domain/site';
import type { Area, Bed, GardenDay, Planting } from '../domain/types';
import { arrange, arrangeOnSite, type Arrangement, type Place } from './arrangement';
import { BedMarker } from './bedMarker';
import { BedStand } from './bedStand';
import { coverHeight } from './covers/cover';
import { CELL, distanceToCell, groundRect, soilLevel } from './layout';
import type { Ground, VisiblePlants } from './life/surroundings';
import type { Subject } from './shots';
import { SiteModel } from './site/siteModel';
import { DECK_HEIGHT, DECK_MARGIN, Terrace } from './terrace';

/** Stützen ragen etwas über die Pflanzen hinaus. */
const SUPPORT_OVERHANG = 1.06;
/** So weit bleiben die Grasbüschel weg, in Metern. */
const GRASS_MARGIN = 0.2;

export interface SceneBeds {
  readonly group: BedGroup;
  /** Das gewählte Beet, eines aus der Gruppe. */
  readonly current: BedYear;
  /** Wo alles steht. Fehlt, wenn nur die Gruppe zu sehen ist. */
  readonly layout: GardenLayout | undefined;
}

/** Alle Beete im Bild an ihrem Platz, dazu die Terrasse unter Töpfen oder Haus, Bäume und Wege. */
export class BedStands {
  /** Fährt mit den Beeten nach oben, wenn der Boden darunter zu sehen ist. */
  readonly raised = new Group();
  /** Bleibt immer auf dem Rasen. */
  readonly grounded = new Group();
  private readonly stands = new Map<Bed, BedStand>();
  private readonly marker = new BedMarker();
  private placement: Arrangement;
  private terrace: Terrace | undefined;
  private siteModel: SiteModel | undefined;

  constructor(
    private beds: SceneBeds,
    private day: GardenDay,
  ) {
    this.placement = this.arrangeBeds();
    this.updateStands();
    this.placeStands();
    this.highlightCurrent();
  }

  get all(): readonly BedStand[] {
    return [...this.stands.values()];
  }

  get arrangement(): Arrangement {
    return this.placement;
  }

  /** Nur, wenn der ganze Garten zu sehen ist. */
  get site(): SiteModel | undefined {
    return this.siteModel;
  }

  has(bed: Bed): boolean {
    return this.stands.has(bed);
  }

  /** Baut nur um, was sich ändert. Gibt zurück, ob danach etwas an einem anderen Platz steht. */
  show(next: SceneBeds): boolean {
    const isOtherPlace = next.layout !== this.beds.layout;
    this.beds = next;
    const isOtherSet = this.updateStands();
    if (isOtherSet || isOtherPlace) {
      this.placement = this.arrangeBeds();
      this.placeStands();
    }
    this.highlightCurrent();
    return isOtherSet || isOtherPlace;
  }

  setDay(day: GardenDay): void {
    this.day = day;
    for (const stand of this.stands.values()) stand.setDay(day);
    this.siteModel?.setDay(dayOfYear(day));
  }

  /** Drückt alle Pflanzen auf einen Teil ihrer Höhe zusammen. */
  setPlantScale(scale: number): void {
    for (const stand of this.stands.values()) stand.setPlantScale(scale);
  }

  /** Hellt eine Fläche im gewählten Beet auf. Im ganzen Garten wäre sie kaum zu sehen. */
  mark(area: Area | undefined): void {
    const stand = this.stands.get(this.beds.current.bed);
    if (area && stand && !this.beds.layout) this.marker.show(stand, area);
    else this.marker.hide();
  }

  spotOf(bed: Bed): Vector3 | undefined {
    const place = this.placement.places.find((candidate) => candidate.bed === bed);
    return place && new Vector3(place.x, 0, place.z);
  }

  /** Mitte einer Pflanzung auf Höhe der Erde. */
  centerOf({ bedId, area }: Planting): Vector3 {
    const stand = this.all.find(({ bed }) => bed.id === bedId);
    if (!stand) return new Vector3();
    const { centerX, centerZ } = groundRect(stand.bed, area);
    return stand.group.position.clone().add(new Vector3(centerX, soilLevel(stand.bed), centerZ));
  }

  visiblePlants(): VisiblePlants {
    const plants = this.all.map((stand) => stand.visiblePlants());
    return {
      tops: plants.flatMap(({ tops }) => tops),
      blossoms: plants.flatMap(({ blossoms }) => blossoms),
    };
  }

  /** Was die Kamera zeigen soll. */
  get subject(): Subject {
    const { members } = this.beds.group;
    return {
      beds: this.placement,
      soilLevel: Math.max(...members.map(({ bed }) => soilLevel(bed))),
      plantHeight: Math.max(
        0,
        ...members.flatMap(({ plantings }) => plantings.map(usualHeight)),
        ...members.map(({ bed }) => coverHeight(bed) - soilLevel(bed)),
      ),
    };
  }

  /** Wächst hier kein Gras? */
  coversLawn(x: number, z: number): boolean {
    return (
      this.isOnDeck(x, z) ||
      this.siteModel?.isPaved(x, z) === true ||
      (!this.terrace && this.placeAt(x, z, GRASS_MARGIN) !== undefined)
    );
  }

  /** Worauf Schnee und Laub fallen. */
  get ground(): Ground {
    return {
      ...this.placement.plot,
      heightAt: (x, z) => this.heightAt(x, z),
      isWholeGarden: this.siteModel !== undefined,
      highest: this.siteModel?.height ?? 0,
      canopies: this.siteModel?.canopies ?? [],
    };
  }

  /** Höhe der Oberfläche: Rasen, Holzboden, Erde im Beet oder was sonst im Garten steht. */
  private heightAt(x: number, z: number): number {
    const place = this.placeAt(x, z, 0);
    const base = this.isOnDeck(x, z) ? DECK_HEIGHT : (this.siteModel?.topAt(x, z) ?? 0);
    return base + (place ? soilLevel(place.bed) : 0);
  }

  /** Stellt auf, was dazukommt, und räumt weg, was fehlt. Gibt zurück, ob es danach andere Beete sind. */
  private updateStands(): boolean {
    const { members } = this.beds.group;
    const wanted = new Set(members.map(({ bed }) => bed));
    const isSameSet = wanted.size === this.stands.size && members.every(({ bed }) => this.stands.has(bed));
    for (const [bed, stand] of this.stands) {
      if (!wanted.has(bed)) this.removeStand(bed, stand);
    }
    for (const member of members) {
      const known = this.stands.get(member.bed);
      if (known) known.setBedYear(member);
      else this.addStand(member);
    }
    return !isSameSet;
  }

  private addStand(member: BedYear): void {
    const stand = new BedStand(member, this.day);
    this.stands.set(member.bed, stand);
    this.raised.add(stand.group);
  }

  private removeStand(bed: Bed, stand: BedStand): void {
    this.marker.hide();
    this.raised.remove(stand.group);
    stand.dispose();
    this.stands.delete(bed);
  }

  private arrangeBeds(): Arrangement {
    const { layout, group } = this.beds;
    return layout ? arrangeOnSite(layout) : arrange(group.members.map(({ bed }) => bed));
  }

  private placeStands(): void {
    this.rebuildSite();
    this.rebuildTerrace();
    for (const place of this.placement.places) {
      const ground = this.terrace ? DECK_HEIGHT : (this.siteModel?.groundUnder(place) ?? 0);
      this.stands.get(place.bed)?.placeAt(place, ground);
    }
  }

  private rebuildSite(): void {
    this.grounded.clear();
    this.siteModel?.dispose();
    const { layout } = this.beds;
    this.siteModel = layout && new SiteModel(layout, this.placement);
    if (!this.siteModel) return;
    this.siteModel.setDay(dayOfYear(this.day));
    this.grounded.add(this.siteModel.group);
  }

  private rebuildTerrace(): void {
    if (this.terrace) {
      this.raised.remove(this.terrace.group);
      this.terrace.dispose();
    }
    const { current, layout } = this.beds;
    this.terrace = current.bed.kind === 'pot' && !layout ? new Terrace(this.placement) : undefined;
    if (this.terrace) this.raised.add(this.terrace.group);
  }

  private highlightCurrent(): void {
    this.terrace?.highlight(this.beds.current.bed.id);
  }

  private isOnDeck(x: number, z: number): boolean {
    const { width, depth } = this.placement;
    return this.terrace !== undefined && isWithin(x, width) && isWithin(z, depth);
  }

  private placeAt(x: number, z: number, margin: number): Place | undefined {
    return this.placement.places.find((place) => isNearSoil(place.bed, x - place.x, z - place.z, margin));
  }
}

/** Höhe im ausgewachsenen Zustand, samt Stütze. */
function usualHeight({ plantId }: Planting): number {
  return (plantById(plantId).growth.heightCm / 100) * SUPPORT_OVERHANG;
}

/** Liegt die Stelle auf dem Holzboden, der über die Töpfe hinausreicht? */
function isWithin(position: number, extent: number): boolean {
  return Math.abs(position) < extent / 2 + DECK_MARGIN + GRASS_MARGIN;
}

function isNearSoil(bed: Bed, x: number, z: number, margin: number): boolean {
  return soilCells(bed).some(
    (cell) => distanceToCell(cell, x / CELL + bed.cols / 2, z / CELL + bed.rows / 2) * CELL <= margin,
  );
}
