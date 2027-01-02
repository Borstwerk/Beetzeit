/** Tag im Jahr, 1 bis 365. Schaltjahre spielen für die Beetplanung keine Rolle. */
export type DayOfYear = number;

/**
 * Fortlaufender Gartentag: 365 Tage je Jahr, gezählt ab dem Jahr 0. So lassen sich Pflanzungen
 * vergleichen, die über den Jahreswechsel stehen, etwa Knoblauch oder Feldsalat.
 */
export type GardenDay = number;

/** Monatsspanne [von, bis], beide einschließlich. `bis < von` reicht ins Folgejahr. */
export type MonthRange = readonly [from: number, to: number];

/** Wie gut eine Aussage gestützt ist. */
export type Evidence = 'proven' | 'experience' | 'disputed';

type NutrientDemand = 'high' | 'medium' | 'low' | 'none';

export type PlantCategory = 'vegetable' | 'fruit' | 'herb' | 'companion';

/** Wuchsform: bestimmt, welches 3D-Modell eine Pflanze bekommt. */
export type GrowthForm =
  | 'staked'
  | 'climber'
  | 'bush'
  | 'berry'
  | 'shrub'
  | 'leafStalks'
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
  /** Zweites Zeitfenster für die Aussaat, etwa Spinat im Herbst. */
  readonly sowAgain?: MonthRange;
  readonly plantOut?: MonthRange;
  readonly harvest?: MonthRange;
}

export interface Plant {
  readonly id: string;
  readonly name: string;
  /** Nur bei Sorten und eigenen Pflanzen: die Pflanze aus dem Katalog, von der alles Übrige stammt. */
  readonly basedOn?: string;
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
    /** Richtwert: So viele Tage nach der ersten Ernte wird der Platz meist frei. */
    readonly harvestDays: number;
    readonly foliage: string;
    /** Farbe von Frucht, Blüte oder Wurzel. Fehlt, wenn das Laub selbst geerntet wird. */
    readonly accent?: string;
  };
  readonly perennial?: boolean;
  /** Mehrjährig und auch im Winter grün. Alles andere Mehrjährige verliert im Herbst sein Laub. */
  readonly evergreen?: boolean;
  /** Letzter Monat mit Laub, wenn die Pflanze schon vor dem Herbst im Boden verschwindet. */
  readonly leavesUntil?: number;
  /** Mehrjährig, trägt aber erst so viele Jahre nach dem Pflanzen, etwa Spargel. */
  readonly yearsToHarvest?: number;
  /** Übernimmt die Nachbarschaften einer nah verwandten Pflanze, z. B. Rotkohl die von Weißkohl. */
  readonly relationsLike?: string;
  readonly tip?: string;
  /** Quellen für Monate, Abstände, Höhe und Kulturdauer. Leer: Richtwerte ohne Beleg. */
  readonly sources: readonly string[];
}

/** Eigene Sorte oder Pflanze. Was fehlt, gilt wie bei der Grundlage. */
export interface OwnPlant {
  readonly id: string;
  readonly name: string;
  /** Pflanze aus dem Katalog, der sie am ähnlichsten ist. */
  readonly basedOn: string;
  readonly heightCm?: number;
  readonly spacing?: Spacing;
  /** Monate, in denen sie ins Beet kommt, gesät oder gepflanzt wie die Grundlage. */
  readonly start?: MonthRange;
  readonly harvest?: MonthRange;
  readonly daysToHarvest?: number;
  /** Farbe von Frucht oder Blüte. */
  readonly color?: string;
  readonly note?: string;
}

/** Bekannte Sorte aus dem Katalog. */
export interface Variety extends Omit<OwnPlant, 'note'> {
  /** Was sie von anderen unterscheidet. */
  readonly about: string;
  readonly sources: readonly string[];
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

/** Hochbeet mit Brettern, ebenerdiges Beet oder ein Gefäß, vom Topf bis zum Balkonkasten. */
export type BedKind = 'raised' | 'ground' | 'pot';

/** Was ein Beet vor Kälte schützt. Das Gewächshaus ist ungeheizt, auch ein Folientunnel zählt dazu. */
export type BedCover = 'fleece' | 'coldFrame' | 'greenhouse';

/** Erdtiefen, bei denen nicht mehr alles wächst. Gemessen in cm. */
export type ShallowDepth = 15 | 20 | 30 | 40;

/** In wie viele Felder Pflanzsteine die Erde eines Beets teilen. */
export type StoneFields = 1 | 2 | 3 | 4;

/** Pflanzsteine, die anders aussehen als der schmale, eckige mit einer Öffnung. `divided` hat innen eine Strebe. */
export type StoneKind = 'divided' | 'large' | 'round' | 'halfRound';

/** Außenmaße in Zentimetern, wie nachgemessen: Breite von West nach Ost, Länge von Nord nach Süd. */
export interface BedMeasures {
  readonly width: number;
  readonly length: number;
}

export interface Bed {
  readonly id: string;
  readonly name: string;
  readonly kind: BedKind;
  readonly cols: number;
  readonly rows: number;
  /**
   * Welche Felder Erde sind, eine Zeile je Reihe von Nord nach Süd: `#` ist Erde, `.` nicht. Fehlt bei
   * rechteckigen Beeten.
   */
  readonly soil?: readonly string[];
  /** Fehlt, wenn die Felder genau aufgehen. Geplant wird immer mit den Feldern. */
  readonly measuredCm?: BedMeasures;
  /** Wie tief die Erde ist. Fehlt, wenn sie für alles reicht. */
  readonly depthCm?: ShallowDepth;
  /** Fehlt, wenn der Rand nicht aus Pflanzsteinen besteht. */
  readonly stoneFields?: StoneFields;
  /** Fehlt ohne Pflanzsteine und bei schmalen, eckigen mit einer Öffnung. */
  readonly stoneKind?: StoneKind;
  /** Fehlt, wenn das Beet im Freien liegt. */
  readonly cover?: BedCover;
}

/** Schneiden, düngen, vor Frost schützen. Einjähriges wird höchstens gedüngt. */
export type CareKind = 'cut' | 'feed' | 'protect';

export type SeasonEventKind = 'sow' | 'plantOut' | 'harvest' | 'bloom' | 'clear' | CareKind;

/** Eine abgehakte Aufgabe. Das Jahr zählt mit, weil Erdbeeren jedes Jahr zu ernten sind. */
export interface DoneMark {
  readonly kind: SeasonEventKind;
  readonly year: number;
}

export interface Planting {
  readonly id: string;
  readonly bedId: string;
  readonly plantId: string;
  readonly area: Area;
  readonly from: GardenDay;
  /** Letzter Tag im Beet. Dauerkulturen ohne geplantes Ende stehen bis `OPEN_END`. */
  readonly to: GardenDay;
  readonly done?: readonly DoneMark[];
  /** Name, den jemand seiner Pflanze gegeben hat, etwa „Karl“. */
  readonly nickname?: string;
}

/** Was eine Ernte gebracht hat, ganzzahlig. */
export interface Harvest {
  readonly amount: number;
  readonly unit: 'gram' | 'piece';
}

/** Eintrag im Gartentagebuch. Die Fotos selbst liegen woanders, sie sind zu groß für den Garten. */
export interface JournalEntry {
  readonly id: string;
  readonly day: GardenDay;
  readonly text: string;
  readonly plantId?: string;
  readonly bedId?: string;
  readonly harvest?: Harvest;
  readonly photoIds?: readonly string[];
}

/** Wie oft eine eigene Aufgabe wiederkommt. Fehlt die Angabe, dann nie. */
export type Repeat = 'weekly' | 'everyTwoWeeks' | 'monthly' | 'yearly';

/** Selbst eingetragene Aufgabe, etwa „jeden Samstag gießen“. */
export interface OwnTask {
  readonly id: string;
  readonly text: string;
  /** Beim ersten Mal. Danach richten sich auch Wochentag und Datum der Wiederholungen. */
  readonly day: GardenDay;
  readonly repeat?: Repeat;
  /** Letzter möglicher Tag. Fehlt, wenn die Wiederholung kein Ende hat. */
  readonly until?: GardenDay;
  /** Fehlt, wenn die Aufgabe den ganzen Garten betrifft. */
  readonly bedId?: string;
  readonly doneDays?: readonly GardenDay[];
}

/** Was sonst noch im Garten steht oder liegt. */
export type SiteThingKind = 'house' | 'shed' | 'tree' | 'hedge' | 'fence' | 'path';

/** Obstbäume, deren Blüte, Ernte und Pflege Beetzeit kennt. */
export type FruitTreeKind =
  'apple' | 'pear' | 'sweetCherry' | 'sourCherry' | 'plum' | 'peach' | 'apricot' | 'quince' | 'walnut';

/** Bäume ohne Ernte, die anders aussehen oder etwas anderes brauchen als ein gewöhnlicher Laubbaum. */
export type OrnamentalTreeKind = 'corkscrewWillow' | 'weepingWillow' | 'birch' | 'conifer';

export type HedgeKind =
  | 'redCurrant'
  | 'blackCurrant'
  | 'gooseberry'
  | 'raspberry'
  | 'blackberry'
  | 'thuja'
  | 'cherryLaurel'
  | 'privet'
  | 'hornbeam';

/** Woraus ein Baum oder eine Hecke im Gartenplan bestehen kann. */
export type WoodyKind = FruitTreeKind | OrnamentalTreeKind | HedgeKind;

/** Was an einem Baum oder einer Hecke im Jahr zu tun ist, jede Arbeit höchstens einmal. */
export type WoodyWork = Extract<SeasonEventKind, 'cut' | 'feed' | 'harvest' | 'protect'>;

export interface SiteThing {
  readonly id: string;
  readonly kind: SiteThingKind;
  /** In Feldern des Gartens. Bei Bäumen die Krone. */
  readonly area: Area;
  /** Fehlt bei allem, was flach ist und keinen Schatten wirft. */
  readonly heightM?: number;
  /** Nur bei Bäumen und Hecken. Fehlt, wenn niemand gesagt hat, was es ist. */
  readonly plant?: WoodyKind;
  /** Was an diesem Baum oder dieser Hecke schon erledigt ist. */
  readonly done?: readonly DoneMark[];
}

/** Der ganze Garten von oben, in Feldern zu 25 cm. Norden ist oben. */
export interface GardenSite {
  readonly cols: number;
  readonly rows: number;
  /** Nordwestecke jedes Beets, nach seiner Kennung. */
  readonly places: Readonly<Record<string, Pick<Area, 'x' | 'y'>>>;
  readonly things: readonly SiteThing[];
}

/** Eine Tüte oder ein Glas Samen im Schrank. */
export interface SeedPacket {
  readonly id: string;
  readonly plantId: string;
  /** Aus diesem Jahr stammen die Samen. */
  readonly year: number;
  /** Für so viele Pflanzen reicht sie. Fehlt, wenn sie auf jeden Fall reicht. */
  readonly plants?: number;
}

/** Wie lange Samen einer Pflanze halten. */
export interface SeedLife {
  /** Jahre vom kürzesten bis zum längsten Wert der Quelle. */
  readonly years: readonly [number, number];
  readonly source: string;
}

/**
 * Etwas, das man über diesen Garten wissen sollte und ihm nicht ansieht. Anders als das Tagebuch hat es kein Datum und
 * gehört zum Ort, nicht zu dem, der es aufschreibt.
 */
export interface GardenNote {
  readonly id: string;
  readonly text: string;
  /** Fehlt, wenn es den ganzen Garten betrifft. */
  readonly bedId?: string;
  /** Von wem das Wissen stammt. Kommt beim Verschenken dazu. */
  readonly by?: string;
}

/** Alles, was gespeichert wird. */
export interface Garden {
  readonly beds: readonly Bed[];
  readonly plantings: readonly Planting[];
  /** Fehlt, solange niemand den Garten angeordnet hat. */
  readonly site?: GardenSite;
  /** Fehlt, solange keine angelegt ist. */
  readonly ownPlants?: readonly OwnPlant[];
  /** Fehlt, solange nichts geschrieben ist. */
  readonly journal?: readonly JournalEntry[];
  /** Fehlt, solange keine eingetragen ist. */
  readonly ownTasks?: readonly OwnTask[];
  /** Fehlt, solange keine eingetragen sind. */
  readonly seeds?: readonly SeedPacket[];
  /** Fehlt, solange nichts festgehalten ist. */
  readonly notes?: readonly GardenNote[];
}
