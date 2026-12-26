import { expect } from '@playwright/test';
import { test } from './gardenPage';

test('eine Sorte lässt sich suchen und später wechseln', async ({ garden }) => {
  await garden.createBed('Testbeet');
  await garden.press('Plan');
  await garden.touch(garden.cell(1, 1));
  await expect(garden.page.getByRole('button', { name: /^Möhre Rodelika/ })).toHaveCount(0);
  await garden.plantFirstMatch('Rodelika');
  await expect(garden.page.getByRole('heading', { name: 'Möhre Rodelika' })).toBeVisible();

  await garden.press('Sorte wählen');
  await expect(garden.dialog.getByRole('button', { name: 'Möhre Rodelika ist gewählt' })).toBeDisabled();
  await garden.pressInDialog('Möhre Purple Haze nehmen');
  await expect(garden.page.getByRole('heading', { name: 'Möhre Purple Haze' })).toBeVisible();

  await garden.reload();
  await garden.press('Plan');
  await expect(garden.tiles).toHaveText(/Purple Haze/);
});
