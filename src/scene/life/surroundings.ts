import type { Vector3 } from 'three';

/** Das Gartenstück, auf dem alles landet, in Metern um die Bildmitte. */
export interface Ground {
  readonly width: number;
  readonly depth: number;
  /** Höhe der Oberfläche: Rasen, Erde im Beet oder Holzboden. */
  readonly heightAt: (x: number, z: number) => number;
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
