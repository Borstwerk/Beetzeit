import type { Region } from './region';

/** Beobachtungsort des Deutschen Wetterdienstes. */
export interface Place extends Region {
  readonly state: string;
  /** Meter über dem Meer. */
  readonly height: number;
  readonly lat: number;
  readonly lon: number;
}

export type Position = Pick<Place, 'lat' | 'lon'>;

const KM_PER_DEGREE = 111.3;

/** Orte, deren Name zur Eingabe passt. Zuerst kommt, was damit anfängt. */
export function findPlaces(places: readonly Place[], query: string, limit: number): Place[] {
  const wanted = query.trim().toLocaleLowerCase('de');
  if (!wanted) return [];
  const positionIn = ({ name }: Place): number => name.toLocaleLowerCase('de').indexOf(wanted);
  return places
    .filter((place) => positionIn(place) >= 0)
    .sort(
      (a, b) => Number(positionIn(a) > 0) - Number(positionIn(b) > 0) || a.name.localeCompare(b.name, 'de'),
    )
    .slice(0, limit);
}

/** Die nächstgelegenen Orte, der nächste zuerst. */
export function nearestPlaces(places: readonly Place[], position: Position, limit: number): Place[] {
  return places
    .map((place) => ({ place, km: distanceKm(place, position) }))
    .sort((a, b) => a.km - b.km)
    .slice(0, limit)
    .map(({ place }) => place);
}

function distanceKm(a: Position, b: Position): number {
  const middle = (((a.lat + b.lat) / 2) * Math.PI) / 180;
  return KM_PER_DEGREE * Math.hypot((a.lon - b.lon) * Math.cos(middle), a.lat - b.lat);
}
