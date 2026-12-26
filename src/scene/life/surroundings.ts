import type { Vector3 } from 'three';

/** Ein Baum, von dem etwas herabfällt. */
export interface Canopy {
  readonly x: number;
  readonly z: number;
  /** Radius der Krone. */
  readonly reach: number;
  readonly height: number;
  readonly shedsLeaves: boolean;
  readonly shedsPetals: boolean;
}

/** Das Gartenstück, auf dem alles landet, in Metern um die Bildmitte. */
export interface Ground {
  readonly width: number;
  readonly depth: number;
  /** Höhe der Oberfläche: Rasen, Erde im Beet, Holzboden oder Hausdach. */
  readonly heightAt: (x: number, z: number) => number;
  /** Ist der ganze Garten zu sehen? Dann ist die Kamera weiter weg. */
  readonly isWholeGarden: boolean;
  /** Der höchste Punkt im Garten. */
  readonly highest: number;
  readonly canopies: readonly Canopy[];
}

/** Aus der Entfernung wäre alles Kleine unsichtbar. Deshalb ist es im ganzen Garten größer. */
const WHOLE_GARDEN_SCALE = 2.4;

export function scaleOn({ isWholeGarden }: Ground): number {
  return isWholeGarden ? WHOLE_GARDEN_SCALE : 1;
}

/** Eine sichtbare Pflanze: ihre Spitze und wie weit sie zur Seite reicht. */
export interface PlantTop {
  readonly position: Vector3;
  readonly reach: number;
}

export interface VisiblePlants {
  readonly tops: readonly PlantTop[];
  /** Offene Blüten. */
  readonly blossoms: readonly Vector3[];
}
