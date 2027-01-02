import { expect } from '@playwright/test';
import { test, type GardenPage } from './gardenPage';

test('Ansichten passen auf das Handy', async ({ garden }) => {
  for (const view of ['Garten', 'Boden', 'Plan', 'Beet', 'Heute']) {
    await garden.press(view);
    await expectNothingCutOff(garden, view);
  }
});

test('Dialoge zum Garten passen auf das Handy', async ({ garden }) => {
  await expectDialogFits(garden, 'Neues Beet', 'Eigenes Beet anlegen');
  await garden.startEmptyBed();
  await expectNothingCutOff(garden, 'Größe');
  await garden.openMoreFields();
  await expectNothingCutOff(garden, 'Mehr angeben');
  await garden.page.keyboard.press('Escape');
  await garden.createBed('Testbeet');
  await expectDialogFits(garden, 'Wo liegt dein Garten?', 'Ort wählen');
  await expectDialogFits(garden, 'Mein Garten', 'Mein Garten');
  await expectDialogFits(garden, 'Was sollte man wissen?', 'Mein Garten', 'Etwas festhalten');
  await expectDialogFits(garden, 'Garten verschenken', 'Mein Garten', 'Garten verschenken');
  await expectDialogFits(garden, 'Eigene Pflanze', 'Mein Garten', 'Eigene Pflanze anlegen');
  await expectDialogFits(garden, 'Dein Garten von oben', 'Mein Garten', 'Beete, Haus und Bäume anordnen');
});

test('Tagebuch, Drucken und Termine passen auf das Handy', async ({ garden }) => {
  await garden.createBed('Testbeet');
  await garden.press('Plan');
  await garden.touch(garden.cell(1, 1));
  await garden.plantFirstMatch('Kopfsalat');

  await expectDialogFits(garden, 'Ins Tagebuch schreiben', 'Ernte oder Notiz eintragen');
  await garden.press('Alle Pflanzen');
  await expectDialogFits(garden, 'Neue Aufgabe', 'Eigene Aufgaben');
  await expectDialogFits(garden, 'Einkaufen und Drucken 2027', 'Einkaufen und Drucken');
  await expectDialogFits(garden, 'Termine 2027 für deinen Kalender', 'Termine in den Kalender');
});

/** Öffnet einen Dialog, bei Bedarf über einen anderen, prüft ihn und schließt ihn wieder. */
async function expectDialogFits(
  garden: GardenPage,
  title: string,
  opener: string,
  buttonInside?: string,
): Promise<void> {
  await garden.press(opener);
  if (buttonInside) await garden.pressInDialog(buttonInside);
  await expect(garden.page.getByRole('dialog', { name: title, exact: true })).toBeVisible();
  await expectNothingCutOff(garden, title);
  await garden.page.keyboard.press('Escape');
  await expect(garden.dialog).toBeHidden();
}

async function expectNothingCutOff(garden: GardenPage, place: string): Promise<void> {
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
