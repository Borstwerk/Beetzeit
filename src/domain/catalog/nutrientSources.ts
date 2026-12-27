const LWG_GROUPS = 'lwg-2202';
const LWG_NUMBERS = 'lwg-bericht-2';
const INNSBRUCK = 'innsbruck-gemuese';
const HOME_OWNERS = 'wohneigentum-gemuese';

/**
 * Belege für `demand` bei den Pflanzen. Wo sich Quellen widersprechen, gilt die Einteilung aus Merkblatt 2202 vor den
 * übrigen. Was hier fehlt, ist nach ähnlichen Pflanzen geschätzt.
 */
const PLANTS_BY_SOURCE: Readonly<Record<string, readonly string[]>> = {
  [LWG_GROUPS]: [
    ...['feldsalat', 'radieschen', 'kopfsalat', 'erbse', 'buschbohne', 'stangenbohne', 'zwiebel'],
    ...['eisbergsalat', 'moehre', 'endivie', 'rettich', 'spinat', 'rote_bete', 'gurke', 'kohlrabi'],
    ...['tomate', 'chinakohl', 'sellerie', 'lauch', 'blumenkohl', 'brokkoli', 'rosenkohl'],
    ...['weisskohl', 'rotkohl', 'spitzkohl', 'wirsing'],
  ],
  [LWG_NUMBERS]: [
    ...['kuerbis', 'zucchini', 'kartoffel', 'gruenkohl'],
    ...['fenchel', 'radicchio', 'romanasalat', 'pastinake', 'schwarzwurzel', 'wurzelpetersilie', 'zuckerhut'],
    'meerrettich',
  ],
  [INNSBRUCK]: [
    ...['mais', 'mangold', 'pfluecksalat', 'eichblattsalat', 'lollo_rosso', 'rucola', 'petersilie', 'kerbel'],
    ...['buchweizen', 'gelbsenf', 'inkarnatklee', 'lupine', 'perserklee', 'phacelia', 'sommerwicke'],
  ],
  [HOME_OWNERS]: ['paprika', 'aubergine', 'kartoffel'],
};

/** Quellen dafür, wie viel Dünger eine Pflanze braucht. Leer: Richtwert ohne Beleg. */
export function nutrientSourcesOf(catalogId: string): readonly string[] {
  return Object.entries(PLANTS_BY_SOURCE).flatMap(([source, plants]) =>
    plants.includes(catalogId) ? [source] : [],
  );
}
