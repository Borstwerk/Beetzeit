import { expect } from '@playwright/test';
import { test } from './gardenPage';

test('eine Idee füllt das Beet, und das Beet lässt sich kopieren', async ({ garden }) => {
  await garden.createBed('Testbeet');
  await garden.press('Plan vorschlagen lassen');
  await garden.dialog.getByText('Keine Idee? Such dir eine aus').click();
  await garden.dialog.getByRole('button', { name: /Naschbeet/ }).click();
  await expect(garden.dialog.getByRole('status')).toContainText('Erdbeere');
  await garden.pressInDialog('Plan vorschlagen');
  await garden.pressInDialog('So anlegen');
  await garden.press('Plan');
  const planted = await garden.tiles.count();
  expect(planted).toBeGreaterThan(0);

  await garden.press('Mein Garten');
  await garden.pressInDialog('Testbeet kopieren');
  await expect(garden.page.getByText('„Testbeet 2“ angelegt')).toBeVisible();
  await expect(garden.tiles).toHaveCount(planted);
});

test('ein Beet lässt sich nach der Erntezeit füllen', async ({ garden }) => {
  await garden.createBed('Testbeet');
  await garden.press('Plan vorschlagen lassen');
  await garden.dialog.getByText('Keine Idee? Such dir eine aus').click();
  await garden.dialog.getByRole('button', { name: /Winterbeet/ }).click();
  await expect(garden.dialog.getByLabel('Wann möchtest du ernten?')).toHaveValue('winter');
  await expect(garden.dialog.getByRole('status')).toContainText('Grünkohl');
  await expect(garden.dialog.getByRole('checkbox', { name: 'Radieschen' })).toBeHidden();
  await garden.pressInDialog('Plan vorschlagen');
  await expect(garden.dialog.getByText(/Ernte etwa ab .* November/).first()).toBeVisible();
  await garden.pressInDialog('So anlegen');
  await garden.press('Plan');
  expect(await garden.tiles.count()).toBeGreaterThan(0);
});

test('ein geplantes Beet lässt sich neu planen, und Abbrechen ändert nichts', async ({ garden }) => {
  const planWith = async (idea: RegExp): Promise<void> => {
    await garden.dialog.getByText('Keine Idee? Such dir eine aus').click();
    await garden.dialog.getByRole('button', { name: idea }).click();
    await garden.pressInDialog('Plan vorschlagen');
  };
  const tomatoes = garden.tiles.filter({ hasText: 'Tomate' });
  await garden.createBed('Testbeet');
  await garden.press('Plan vorschlagen lassen');
  await planWith(/Sommerbeet/);
  await garden.pressInDialog('So anlegen');
  await garden.press('Plan');
  const planted = await garden.tiles.count();

  await garden.press('Beet neu planen');
  await garden.pressInDialog('Abbrechen');
  await expect(garden.tiles).toHaveCount(planted);
  await garden.press('Beet neu planen');
  await planWith(/Winterbeet/);
  await garden.pressInDialog('So anlegen');
  await garden.press('Plan');
  await expect(tomatoes).toHaveCount(0);
  await garden.page.getByRole('button', { name: 'Rückgängig' }).first().click();
  await expect(garden.tiles).toHaveCount(planted);
});

test('das 3D-Bild lässt sich als Datei speichern', async ({ garden }) => {
  await garden.createBed('Beet: links/rechts');
  await garden.press('Plan');
  await garden.touch(garden.cell(1, 1));
  await garden.plantFirstMatch('Tomate');
  await garden.press('Alle Pflanzen');
  await garden.press('Beet');
  const saving = garden.page.waitForEvent('download');
  await garden.press('Bild speichern');
  const picture = await saving;
  // WebKit ersetzt Leerzeichen.
  const name = picture.suggestedFilename().replaceAll('_', ' ');
  expect(name).toMatch(/^Beetzeit Beet linksrechts, .*2027\.png$/);
  expect(await picture.failure()).toBeNull();
});
