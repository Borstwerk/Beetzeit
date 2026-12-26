import { expect } from '@playwright/test';
import { boxOf, test, type GardenPage } from './gardenPage';

/** So groß muss ein Feld auf dem Handy mindestens sein, damit man es mit dem Finger trifft. */
const FINGER_PX = 30;

test('ein langes, schmales Beet hat auf dem Handy treffbare Felder', async ({ garden, isMobile }) => {
  test.skip(!isMobile, 'Am großen Bildschirm trifft die Maus auch kleine Felder.');
  await createBed(garden, { width: 150, length: 525 });
  await expectReachable(garden, 21, 6);
});

test('ein breites Beet lässt sich auf dem Handy verschieben', async ({ garden, isMobile }) => {
  test.skip(!isMobile, 'Am großen Bildschirm passt es ganz hinein.');
  await createBed(garden, { width: 525, length: 150 });
  await expect(garden.page.getByRole('button', { name: 'Nach links' })).toBeDisabled();
  await garden.press('Nach rechts →');
  await expect(garden.page.getByRole('button', { name: 'Nach links' })).toBeEnabled();
  await garden.press('Nach rechts →');
  await expect(garden.page.getByRole('button', { name: 'Nach rechts' })).toBeDisabled();
  await expectReachable(garden, 6, 21);
});

async function createBed(
  garden: GardenPage,
  { width, length }: { readonly width: number; readonly length: number },
): Promise<void> {
  await garden.press('Eigenes Beet anlegen');
  await garden.dialog.getByLabel(/Breite in cm/).fill(String(width));
  await garden.dialog.getByLabel(/Länge in cm/).fill(String(length));
  await garden.pressInDialog('Anlegen');
  await expect(garden.dialog).toBeHidden();
}

async function expectReachable(garden: GardenPage, row: number, column: number): Promise<void> {
  const cell = garden.cell(row, column);
  expect((await boxOf(cell)).width).toBeGreaterThanOrEqual(FINGER_PX);
  await garden.touch(cell);
  await garden.plantFirstMatch('Radieschen');
}
