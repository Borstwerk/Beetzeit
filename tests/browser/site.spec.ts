import { expect, type Locator } from '@playwright/test';
import { test, type GardenPage } from './gardenPage';

test('Haus und Baum bleiben, wo sie eingezeichnet wurden', async ({ garden }) => {
  await garden.createBed('Testbeet');
  await openSitePlan(garden);
  await garden.pressInDialog('Haus');
  await garden.pressInDialog('Baum');
  const before = await positionOf(garden, 'Baum');
  await thing(garden, 'Baum').focus();
  await garden.page.keyboard.press('ArrowRight');
  const moved = await positionOf(garden, 'Baum');
  expect(moved.x).toBeGreaterThan(before.x);
  await garden.pressInDialog('Übernehmen');
  await garden.press('Garten');

  await garden.reload();
  await openSitePlan(garden);

  await expect(thing(garden, 'Haus')).toBeVisible();
  expect(await positionOf(garden, 'Baum')).toEqual(moved);
});

async function openSitePlan(garden: GardenPage): Promise<void> {
  await garden.press('Mein Garten');
  await garden.pressInDialog('Beete, Haus und Bäume anordnen');
  await expect(garden.dialog.locator('.site-map')).toBeVisible();
}

function thing(garden: GardenPage, name: string): Locator {
  return garden.dialog.locator(`.site-item[aria-label="${name}"]`);
}

/** Lage auf der Karte in ihrem eigenen Maß. Wie groß die Karte gerade gezeigt wird, spielt so keine Rolle. */
async function positionOf(garden: GardenPage, name: string): Promise<{ x: number; y: number }> {
  const frame = thing(garden, name).locator('.site-frame');
  return { x: Number(await frame.getAttribute('x')), y: Number(await frame.getAttribute('y')) };
}
