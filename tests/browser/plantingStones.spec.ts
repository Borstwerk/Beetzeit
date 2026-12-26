import { expect } from '@playwright/test';
import { test } from './gardenPage';

test('die Sorte der Pflanzsteine bleibt gespeichert', async ({ garden }) => {
  await garden.press('Eigenes Beet anlegen');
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
