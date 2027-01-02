import { expect } from '@playwright/test';
import { test } from './gardenPage';

test('die Sorte der Pflanzsteine bleibt gespeichert', async ({ garden }) => {
  await garden.startEmptyBed();
  await garden.openMoreFields();
  await garden.dialog.getByLabel(/Breite in cm/).fill('200');
  await garden.dialog.getByLabel(/Länge in cm/).fill('200');
  const kinds = garden.dialog.getByLabel('Welche Steine sind es?');
  await expect(kinds).toBeHidden();
  await garden.dialog.getByLabel('Woraus ist der Rand?').selectOption('Pflanzsteine ringsum');
  await kinds.selectOption('Eckig, etwa 50 × 25 cm, zwei Öffnungen wie eine 8');
  await garden.pressInDialog('Anlegen');

  await garden.press('Plan');
  await garden.touch(garden.page.getByRole('button', { name: 'Reihe 1, Feld 1, Pflanzstein, frei' }));
  await garden.plantFirstMatch('Thymian');

  await garden.press('Mein Garten');
  await garden.pressInDialog('Mein Beet ändern');
  await expect(kinds).toHaveValue('divided');
});

test('ein gemessenes Beet lässt sich mit krummen Maßen anlegen', async ({ garden }) => {
  const { dialog, page } = garden;
  await garden.startEmptyBed();
  await garden.openMoreFields();
  await dialog.getByLabel(/Breite in cm/).fill('1,54');
  await dialog.getByLabel(/Länge in cm/).fill('506');
  await expect(dialog.getByText(/rechnet hier mit 150 × 500 cm/)).toBeVisible();
  await dialog
    .getByLabel('Woraus ist der Rand?')
    .selectOption('Pflanzsteine ringsum und eine Reihe quer durch die Mitte');
  // Nur so sind die beiden Hälften gleich groß.
  await expect(dialog.getByText(/rechnet hier mit 150 × 525 cm/)).toBeVisible();
  await garden.pressInDialog('Anlegen');
  // Erst dann ist das Beet auch gespeichert.
  await expect(page.locator('option', { hasText: 'Mein Beet' })).toBeAttached();

  await garden.reload();
  await garden.press('Plan');
  await expect(page.getByRole('button', { name: 'Reihe 11, Feld 3, Pflanzstein, frei' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Reihe 21, Feld 6, Pflanzstein, frei' })).toBeVisible();
  await garden.press('Mein Garten');
  await expect(dialog.getByText('154 × 506 cm')).toBeVisible();
  await garden.pressInDialog('Mein Beet ändern');
  await expect(dialog.getByLabel(/Länge in cm/)).toHaveValue('506');
});
