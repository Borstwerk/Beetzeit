import { fromIsoDate } from './calendar';
import type { GardenDay } from './types';

/** Die Datei lässt sich nicht als Garten lesen. Die Meldung ist für Nutzer geschrieben. */
export class GardenFileError extends Error {
  override readonly name = 'GardenFileError';
}

export function parseJson(text: string): unknown {
  try {
    return JSON.parse(text);
  } catch {
    throw new GardenFileError('Das ist keine Sicherung von Beetzeit.');
  }
}

export function asRecord(value: unknown): Record<string, unknown> {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) throw damaged();
  return value as Record<string, unknown>;
}

export function asList(value: unknown): unknown[] {
  if (!Array.isArray(value)) throw damaged();
  return value;
}

export function asText(value: unknown): string {
  if (typeof value !== 'string' || value === '') throw damaged();
  return value;
}

export function asCount(value: unknown, max: number, min = 1): number {
  if (typeof value !== 'number' || !Number.isInteger(value) || value < min || value > max) throw damaged();
  return value;
}

export function asDay(value: unknown): GardenDay {
  const day = fromIsoDate(asText(value));
  if (day === undefined) throw damaged();
  return day;
}

export function requireUnique(entries: readonly { readonly id: string }[]): void {
  if (new Set(entries.map((entry) => entry.id)).size !== entries.length) throw damaged();
}

export function damaged(): GardenFileError {
  return new GardenFileError('Die Sicherung ist beschädigt und wurde nicht geladen.');
}
