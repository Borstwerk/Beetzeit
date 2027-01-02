const UNITS: Readonly<Record<string, string>> = { cm: 'Zentimeter', m: 'Meter', g: 'Gramm' };

/** Was Stimmen sonst buchstabieren oder verschlucken, in ganzen Wörtern. */
export function spokenText(text: string): string {
  return text
    .replace(/(?<=\d ?)×(?= ?\d)/g, ' mal ')
    .replace(/(?<=\d) ?[–-] ?(?=\d)/g, ' bis ')
    .replace(/(?<=\d) (cm|m|g)(?![\p{L}\d])/gu, (_, unit: string) => ` ${UNITS[unit] ?? unit}`)
    .replaceAll(' · ', ', ')
    .replace(/\s+/g, ' ')
    .trim();
}
