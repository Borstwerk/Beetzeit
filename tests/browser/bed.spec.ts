import { expect } from '@playwright/test';
import { boxOf, test } from './gardenPage';

test.beforeEach(async ({ garden }) => {
  await garden.createBed('Testbeet');
  await garden.press('Plan');
});

test('ein bepflanztes Beet ist nach dem Neuladen noch da', async ({ garden }) => {
  await garden.touch(garden.cell(1, 1));
  await garden.plantFirstMatch('Kopfsalat');

  await garden.reload();
  await garden.press('Plan');

  await expect(garden.page.getByRole('group', { name: /^Testbeet von oben/ })).toBeVisible();
  await expect(garden.tiles).toHaveCount(1);
  await expect(garden.tiles).toHaveAccessibleName(/Kopfsalat/);
});

test('eine Fläche lässt sich nicht über eine Pflanze ziehen', async ({ garden }) => {
  await garden.touch(garden.cell(1, 3));
  await garden.plantFirstMatch('Kopfsalat');

  await garden.startDrag(garden.cell(1, 1), garden.cell(1, 5));
  const area = await boxOf(garden.pickedArea);
  const plant = await boxOf(garden.tiles);
  await garden.drop();

  expect(area.x + area.width).toBeLessThanOrEqual(plant.x + 1);
});

test('Tastatur: pflanzen, zurücknehmen und wiederholen', async ({ garden }) => {
  const { keyboard } = garden.page;
  await garden.cell(1, 1).focus();
  await keyboard.press('ArrowRight');
  await expect(garden.cell(1, 2)).toBeFocused();
  await keyboard.press('Enter');
  await garden.plantFirstMatch('Kopfsalat');

  // Im Suchfeld gehört Strg+Z dem Browser.
  await garden.cell(1, 1).focus();
  await keyboard.press('Control+z');
  await expect(garden.tiles).toHaveCount(0);
  await keyboard.press('Control+y');
  await expect(garden.tiles).toHaveCount(1);
});
