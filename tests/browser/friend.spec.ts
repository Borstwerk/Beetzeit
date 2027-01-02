import { expect } from '@playwright/test';
import { expectNothingCutOff } from './cutOff';
import { test, type GardenPage } from './gardenPage';

async function nameLettuce(garden: GardenPage): Promise<void> {
  await garden.createBed('Testbeet');
  await garden.press('Plan');
  await garden.touch(garden.cell(1, 1));
  await garden.plantFirstMatch('Kopfsalat');
  await garden.press('Namen geben');
  await garden.dialog.getByLabel('Name für: Kopfsalat').fill('Karl');
  await garden.pressInDialog('So heißt sie');
}

test('eine Pflanze bekommt einen Namen und erzählt gleich von sich', async ({ garden }) => {
  await nameLettuce(garden);
  const { dialog, page } = garden;
  await expect(dialog).toHaveAccessibleName('Besuch bei Karl');
  await expect(dialog.getByText('Hallo, ich bin Karl! Die Großen nennen mich Kopfsalat.')).toBeVisible();
  await expectNothingCutOff(garden, 'Besuch');
  await garden.pressInDialog('Tschüss, Karl!');
  await expect(page.getByRole('heading', { name: 'Das ist Karl' })).toBeVisible();

  await garden.reload();
  await garden.press('Heute');
  await garden.press('Karl');
  await expect(dialog).toHaveAccessibleName('Besuch bei Karl');
  await page.keyboard.press('Escape');
  await expect(page.getByRole('button', { name: 'Karl', exact: true })).toBeFocused();
});

test('ohne Namen geht es nicht weiter, und ein Name lässt sich wegnehmen', async ({ garden }) => {
  await nameLettuce(garden);
  const { dialog, page } = garden;
  await garden.pressInDialog('Tschüss, Karl!');
  await garden.press('Namen ändern');
  await dialog.getByLabel('Name für: Kopfsalat').fill(' ');
  await garden.pressInDialog('So heißt sie');
  await expect(dialog.getByRole('alert')).toHaveText('Denk dir einen Namen aus.');
  await garden.pressInDialog('Namen wegnehmen');
  await expect(page.getByRole('button', { name: 'Namen geben', exact: true })).toBeVisible();
  await expect(dialog).toHaveCount(0);
});
