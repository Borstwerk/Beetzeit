import { expect } from '@playwright/test';
import { test } from './gardenPage';

test('ist eine Pflanze eingegangen, zeigt Beetzeit, was dort noch wächst', async ({ garden }) => {
  const { page } = garden;
  await garden.createBed('Testbeet');
  await garden.press('Plan');
  await garden.touch(garden.cell(1, 1));
  await garden.plantFirstMatch('Kopfsalat');
  const isLost = page.getByRole('button', { name: 'Sie ist eingegangen' });
  await page.getByLabel('Ins Beet').fill('2027-04-01');

  await garden.touch(isLost);
  await expect(page.getByText('Das passiert auch den Besten.')).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Was soll hier wachsen?' })).toBeInViewport();
  await expect(garden.tiles).toHaveCount(0);

  await garden.touch(page.locator('.toast').getByRole('button', { name: 'Rückgängig' }));
  await expect(garden.tiles).toHaveCount(1);
});
