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

/** Der Beobachtungsort, aus dem diese Region stammt. */
export function findPlace(places: readonly Place[], region: Region): Place | undefined {
  return places.find(({ name, starts }) => name === region.name && String(starts) === String(region.starts));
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
