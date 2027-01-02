import { expect } from '@playwright/test';
import type { GardenPage } from './gardenPage';

export async function expectNothingCutOff(garden: GardenPage, place: string): Promise<void> {
  const width = garden.page.viewportSize()?.width ?? 0;
  expect(await garden.page.evaluate(findCutOff, width), `Abgeschnitten bei „${place}“`).toEqual([]);
}

/** Läuft im Browser: Was ragt aus dem Bildschirm oder aus dem Feld, in dem es steht? */
function findCutOff(screenWidth: number): readonly string[] {
  const TOLERANCE = 1;
  const describe = (element: Element): string =>
    `${element.tagName.toLowerCase()} „${(element.closest('label') ?? element).textContent.trim().slice(0, 40)}“`;
  const isOutside = (element: Element): boolean => {
    const { left, right } = element.getBoundingClientRect();
    const field = element.closest('.field')?.getBoundingClientRect();
    return left < -TOLERANCE || right > Math.min(screenWidth, field?.right ?? screenWidth) + TOLERANCE;
  };
  const hasHiddenText = (element: Element): boolean =>
    element.matches('button') && element.scrollWidth > element.clientWidth + TOLERANCE;
  return [...document.querySelectorAll('button, input, select, textarea, label, h1, h2, h3, p')]
    .filter((element) => element.checkVisibility({ visibilityProperty: true }))
    .filter((element) => isOutside(element) || hasHiddenText(element))
    .map(describe);
}
