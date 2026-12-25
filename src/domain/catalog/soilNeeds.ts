/** Wie viel Erde eine Pflanze unter sich braucht. */
export interface SoilNeed {
  readonly cm: number;
  /** Leer: Richtwert ohne Beleg. */
  readonly sources: readonly string[];
}

const UC = 'ucanr-kuebel';
const CORNELL = 'cornell-kuebel';
const BOSTON = 'boston-kuebel';
const MARYLAND = 'umd-kuebel';
const OEKOTEST = 'oekotest-kuebel';

const need = (cm: number, ...sources: readonly string[]): SoilNeed => ({ cm, sources });

/**
 * Geringste Erdtiefe in Töpfen und flachen Beeten. Die Quellen weichen stark voneinander ab. Bei Pflanzen mit
 * langen Wurzeln oder viel Blattmasse gilt deshalb eher der vorsichtige Wert, bei Salat und Radieschen der kleine.
 */
export const SOIL_NEEDS: Readonly<Record<string, SoilNeed>> = {
  zwiebel: need(20),
  knoblauch: need(20, CORNELL),
  lauch: need(30),
  schnittlauch: need(15, UC, BOSTON),
  schalotte: need(20),
  fruehlingszwiebel: need(15, UC, BOSTON),
  winterheckenzwiebel: need(20),

  weisskohl: need(30),
  brokkoli: need(30, BOSTON),
  blumenkohl: need(30),
  gruenkohl: need(30, UC, CORNELL, BOSTON),
  kohlrabi: need(20),
  radieschen: need(15, UC, CORNELL),
  rucola: need(15, MARYLAND),
  gelbsenf: need(20),
  rotkohl: need(30),
  spitzkohl: need(30),
  wirsing: need(30),
  rosenkohl: need(30),
  palmkohl: need(30, UC, CORNELL, BOSTON),
  chinakohl: need(30),
  pak_choi: need(15, CORNELL),
  asiasalat: need(15, CORNELL, MARYLAND),
  rettich: need(30),
  mairuebe: need(20),
  steckruebe: need(30),
  gartenkresse: need(15),

  kopfsalat: need(15, UC, CORNELL, BOSTON),
  pfluecksalat: need(15, UC, CORNELL, BOSTON),
  eisbergsalat: need(20, UC, BOSTON),
  romanasalat: need(20, UC, CORNELL, BOSTON),
  endivie: need(20, MARYLAND),
  radicchio: need(20),
  zuckerhut: need(20),
  schwarzwurzel: need(50),
  topinambur: need(40),
  tagetes: need(20),
  ringelblume: need(20),
  sonnenblume: need(40),
  kamille: need(20),

  zucchini: need(40, UC, BOSTON),
  gurke: need(40, UC, BOSTON, MARYLAND),
  kuerbis: need(40, UC, BOSTON),
  hokkaido: need(40, UC, BOSTON),
  butternut: need(40, UC, BOSTON),
  melone: need(40),

  buschbohne: need(30, UC, CORNELL),
  stangenbohne: need(40, UC, CORNELL),
  feuerbohne: need(40),
  dicke_bohne: need(30),
  erbse: need(30, UC, CORNELL),
  zuckererbse: need(30, UC, CORNELL),
  inkarnatklee: need(20),

  basilikum: need(20, UC, CORNELL),
  thymian: need(20, UC),
  bohnenkraut: need(20, UC),
  salbei: need(30, UC),
  rosmarin: need(30, UC),
  oregano: need(20, UC),
  majoran: need(20, UC),
  minze: need(20, UC),
  zitronenmelisse: need(20, UC),
  lavendel: need(30),

  tomate: need(40, UC, BOSTON),
  // Kleinere Tomaten kommen auch im Eimer zurecht.
  cocktailtomate: need(30, UC, BOSTON, MARYLAND),
  paprika: need(30, UC, BOSTON, MARYLAND),
  chili: need(30, UC, BOSTON, MARYLAND),
  aubergine: need(30, UC, BOSTON),
  kartoffel: need(40, UC, BOSTON, OEKOTEST),
  andenbeere: need(40),

  feldsalat: need(15),
  spinat: need(20, UC, CORNELL, BOSTON),
  mangold: need(30, UC, CORNELL),
  rote_bete: need(30, CORNELL, BOSTON),
  mais: need(40, BOSTON),
  kapuzinerkresse: need(20),
  borretsch: need(30),
  phacelia: need(20),
  gartenmelde: need(20),
  erdbeere: need(20),
  suesskartoffel: need(40),
  rhabarber: need(50),
  buchweizen: need(20),
  winterportulak: need(15),

  moehre: need(30, UC, CORNELL, BOSTON, OEKOTEST),
  sellerie: need(30),
  fenchel: need(30),
  petersilie: need(20, UC, CORNELL),
  dill: need(30, UC),
  pastinake: need(40),
  wurzelpetersilie: need(40),
  stangensellerie: need(30),
  koriander: need(20, UC),
  kerbel: need(20, UC),
  liebstoeckel: need(40),

  patisson: need(40),
  wassermelone: need(40),

  adzukibohne: need(30),
  limabohne: need(30),
  spargelbohne: need(40),
  kichererbse: need(30),
  perserklee: need(20),
  lupine: need(30),
  sommerwicke: need(20),

  zuckerwurzel: need(40),
  kuemmel: need(30),
  anis: need(20),
  gewuerzfenchel: need(40),
  schnittsellerie: need(20),

  eichblattsalat: need(15),
  lollo_rosso: need(15),
  chicoree: need(40),
  haferwurzel: need(40),
  artischocke: need(50),
  cardy: need(50),
  estragon: need(30),
  kornblume: need(20),
  zinnie: need(20),
  kosmee: need(30),
  sommeraster: need(20),
  sonnenhut: need(20),
  strohblume: need(20),
  dahlie: need(30),

  ruebstiel: need(20),
  herbstruebe: need(30),
  teltower_ruebchen: need(20),
  loeffelkraut: need(15),
  oelrettich: need(30),
  meerrettich: need(50),

  baerlauch: need(20),
  gemuesezwiebel: need(20),

  bergbohnenkraut: need(20),
  ysop: need(30),
  knollenziest: need(30),

  erdbeerspinat: need(20),
  gemueseamarant: need(20),
  sauerampfer: need(30),
  pimpinelle: need(20),
  neuseelaender_spinat: need(30),
  eiskraut: need(20),
  sommerportulak: need(15),
  malabarspinat: need(30),
  gruenspargel: need(50),
  waldmeister: need(15),
  loewenmaul: need(20),

  himbeere: need(40),
  brombeere: need(50),
  johannisbeere: need(50),
  schwarze_johannisbeere: need(50),
  stachelbeere: need(50),
  heidelbeere: need(50),
};

export function soilNeedOf(plantId: string): SoilNeed {
  const found = SOIL_NEEDS[plantId];
  if (!found) throw new Error(`Ohne Angabe zur Erdtiefe: ${plantId}`);
  return found;
}
