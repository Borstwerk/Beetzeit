import type { BufferGeometry, Vector3 } from 'three';

/** Bauplan einer Pflanze in voller Größe. Der Ursprung liegt am Boden in der Pflanzenmitte. */
export interface PlantBlueprint {
  readonly foliage: BufferGeometry;
  /** Früchte, Blüten oder Wurzeln. Sie wachsen und reifen unabhängig vom Laub. */
  readonly produce?: {
    readonly geometry: BufferGeometry;
    readonly positions: readonly Vector3[];
    /** Endfarbe, wenn die Frucht unreif grün beginnt. Fehlt bei Blüten und Wurzeln. */
    readonly ripensTo?: string;
    /** Offene Blüten, zu denen Bienen und Schmetterlinge fliegen. */
    readonly isBlossom?: boolean;
  };
  /** Holz, das auch im Winter steht. Das Laub daran fällt in der Reihenfolge der Eckpunkte, das letzte zuerst. */
  readonly branches?: BufferGeometry;
  /** Rankhilfe: steht ab dem Pflanztag in voller Höhe. */
  readonly support?: BufferGeometry;
}

/** Was ein Bauplan über die Pflanze wissen muss, in Metern. */
export interface PlantDimensions {
  readonly height: number;
  readonly spread: number;
  readonly foliage: string;
  readonly accent: string | undefined;
}

export type BlueprintBuilder = (plant: PlantDimensions) => PlantBlueprint;
