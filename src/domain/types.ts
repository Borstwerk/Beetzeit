/** Tag im Jahr, 1 bis 365. Schaltjahre spielen für die Beetplanung keine Rolle. */
export type DayOfYear = number;

/** Monatsspanne [von, bis], beide einschließlich. `bis < von` reicht ins Folgejahr. */
export type MonthRange = readonly [from: number, to: number];

/** Wie gut eine Aussage gestützt ist. */
export type Evidence = 'proven' | 'experience' | 'disputed';

export type NutrientDemand = 'high' | 'medium' | 'low' | 'none';

export type PlantCategory = 'vegetable' | 'fruit' | 'herb' | 'companion';

/** Wuchsform: bestimmt, welches 3D-Modell eine Pflanze bekommt. */
export type GrowthForm =
  | 'staked'
  | 'climber'
  | 'bush'
  | 'berry'
  | 'sprawling'
  | 'head'
  | 'rosette'
  | 'feathery'
  | 'grassy'
  | 'corn'
  | 'stalk'
  | 'herb'
  | 'flower'
  | 'tallFlower';

/** Platzbedarf im 25-cm-Raster: mehrere Pflanzen je Feld oder eine Pflanze auf side × side Feldern. */
export type Spacing = { readonly perCell: number } | { readonly side: number };

export interface PlantCalendar {
  readonly indoors?: MonthRange;
  readonly sow?: MonthRange;
  readonly plantOut?: MonthRange;
  readonly harvest?: MonthRange;
}

export interface Plant {
  readonly id: string;
  readonly name: string;
  readonly latin: string;
  readonly family: string;
  readonly category: PlantCategory;
  readonly demand: NutrientDemand;
  readonly spacing: Spacing;
  readonly calendar: PlantCalendar;
  readonly growth: {
    readonly form: GrowthForm;
    readonly heightCm: number;
    readonly spreadCm: number;
    /** Richtwert: Tage vom Säen oder Auspflanzen im Beet bis zur ersten Ernte oder Blüte. */
    readonly daysToHarvest: number;
    readonly foliage: string;
    /** Farbe von Frucht, Blüte oder Wurzel. Fehlt, wenn das Laub selbst geerntet wird. */
    readonly accent?: string;
  };
  readonly perennial?: boolean;
  /** Übernimmt die Nachbarschaften einer nah verwandten Pflanze, z. B. Rotkohl die von Weißkohl. */
  readonly relationsLike?: string;
  readonly tip?: string;
  /** `draft`: Richtwerte sind noch nicht gegen eine Fachquelle geprüft. */
  readonly dataStatus: 'reviewed' | 'draft';
}

export interface PlantFamily {
  readonly name: string;
  /** Empfohlene Anbaupause in Jahren; 0 heißt keine nötig. */
  readonly breakYears: number;
  readonly breakText: string;
  readonly source: string;
  readonly color: string;
}

export interface Source {
  readonly title: string;
  readonly url?: string;
}

export type RelationKind = 'good' | 'bad' | 'disputed' | 'sameFamily';

export interface Relation {
  readonly kind: RelationKind;
  readonly reason: string;
  readonly evidence: Evidence;
  readonly source: string;
}

/** Rechteck in Rasterfeldern. x zählt nach Osten, y nach Süden. */
export interface Area {
  readonly x: number;
  readonly y: number;
  readonly w: number;
  readonly h: number;
}

export interface Bed {
  readonly id: string;
  readonly name: string;
  readonly cols: number;
  readonly rows: number;
}

export interface Planting {
  readonly id: string;
  readonly bedId: string;
  readonly plantId: string;
  readonly year: number;
  readonly area: Area;
  readonly from: DayOfYear;
  readonly to: DayOfYear;
}
