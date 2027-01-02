import { expect } from '@playwright/test';
import { expectNothingCutOff } from './cutOff';
import { test, type GardenPage } from './gardenPage';

const IN_AUGUST = new Date('2027-08-20T10:00:00');

/** Im August trägt das Beispiel am meisten. */
async function openInAugust(garden: GardenPage): Promise<void> {
  await garden.page.clock.setFixedTime(IN_AUGUST);
  await garden.reload();
  await garden.press('Heute');
  await garden.press('Was koche ich heute?');
}

test('aus dem, was reif ist, werden Gerichte', async ({ garden }) => {
  await openInAugust(garden);
  const { dialog } = garden;
  await expect(dialog).toHaveAccessibleName('Was koche ich heute?');
  await expect(dialog.getByRole('button', { name: 'Tomate', exact: true })).toBeVisible();
  const first = dialog.locator('.fold-card').first();
  await expect(first).toContainText('Aus deinem Garten:');
  await garden.touch(first.locator('summary'));
  await expect(first.getByRole('heading', { name: 'So geht’s' })).toBeVisible();

  const shown = await dialog.locator('.fold-card').count();
  await garden.pressInDialog('Mehr Ideen');
  expect(await dialog.locator('.fold-card').count()).toBeGreaterThan(shown);
  await expect(dialog.locator('.fold-card > summary').nth(shown)).toBeFocused();
});

test('zu viel von etwas: ein Tipp zeigt, wohin damit, und führt zurück', async ({ garden }) => {
  await openInAugust(garden);
  const { dialog } = garden;
  await garden.pressInDialog('Tomate');
  await expect(dialog.getByRole('heading', { name: 'Tomate' })).toBeFocused();
  await expect(dialog.getByText('Nicht in den Kühlschrank!')).toBeVisible();
  await expect(dialog.getByText('Einfrieren', { exact: true })).toBeVisible();
  await expect(dialog.getByText('nicht auf Vorrat in Öl')).toBeVisible();
  await expect(dialog.getByRole('link', { name: /Verbraucherzentrale/ })).toBeVisible();
  await expectNothingCutOff(garden, 'Tomate');
  await garden.pressInDialog('‹ Alles, was reif ist');
  await expect(dialog.getByRole('button', { name: 'Tomate', exact: true })).toBeFocused();
});

test('„Heute“ kocht mit dem wirklichen Tag, die Seitenleiste mit dem gezeigten', async ({ garden }) => {
  const { dialog } = garden;
  await garden.createBed('Testbeet');
  await garden.press('Plan');
  await garden.touch(garden.cell(1, 1));
  await garden.plantFirstMatch('Kopfsalat');
  await garden.press('Alle Pflanzen');
  // Nach dem Anlegen steht der Regler im Sommer, dann ist der Salat schon reif.
  await garden.press('Was kann ich kochen?');
  await expect(dialog).toHaveAccessibleName('Was koche ich am 15. Juni?');
  await expect(dialog.getByRole('button', { name: 'Kopfsalat', exact: true })).toBeVisible();
  await garden.pressInDialog('Schließen');

  await garden.press('Heute');
  await garden.press('Was koche ich heute?');
  await expect(dialog.getByText('Im Garten ist gerade nichts reif.')).toBeVisible();
  await expect(dialog.getByText('Als Nächstes wird reif: Kopfsalat')).toBeVisible();
});
