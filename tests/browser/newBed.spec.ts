import { expect } from '@playwright/test';
import { boxOf, test, type GardenPage } from './gardenPage';

async function choose(garden: GardenPage, ...names: readonly string[]): Promise<void> {
  for (const name of names) await garden.touch(garden.dialog.locator('.chip', { hasText: name }).first());
}

test('von den Lieblingen geht es über die Größe gleich in den Film', async ({ garden }) => {
  await garden.press('Eigenes Beet anlegen');
  const goOn = garden.dialog.getByRole('button', { name: 'Weiter' });
  await expect(goOn).toBeDisabled();
  await expect(goOn).toBeInViewport({ ratio: 1 });
  // Unter der Leiste mit den Knöpfen darf nichts von der Auswahl hervorschauen.
  const actions = await boxOf(garden.dialog.locator('.dialog-actions'));
  const dialog = await boxOf(garden.dialog);
  expect(Math.abs(actions.y + actions.height - dialog.y - dialog.height)).toBeLessThanOrEqual(1);
  await choose(garden, 'Tomate', 'Möhre');
  await garden.pressInDialog('Weiter');
  await garden.touch(garden.dialog.getByRole('button', { name: /^Lang/ }));
  await expect(garden.dialog.getByLabel(/Breite in cm/)).toHaveValue('300');
  await garden.pressInDialog('Wachsen lassen');

  await expect(garden.dialog.getByText('Mein Beet')).toBeVisible();
  await garden.pressInDialog('Überspringen');
  await garden.pressInDialog('Zu meinem Beet');
  await garden.press('Plan');
  await expect(garden.tiles.filter({ hasText: 'Tomate' }).first()).toBeVisible();

  // Beet und Plan sind ein Schritt: Danach ist wieder das Beispiel da.
  await garden.page.getByRole('button', { name: 'Rückgängig' }).first().click();
  await expect(garden.page.getByText('Das ist ein Beispiel')).toBeVisible();
});

test('beim Zurückgehen ist noch alles da, und Abbrechen ändert nichts', async ({ garden }) => {
  await garden.press('Eigenes Beet anlegen');
  await choose(garden, 'Gurke');
  await garden.pressInDialog('Weiter');
  await garden.dialog.getByLabel(/Breite in cm/).fill('150');
  await garden.pressInDialog('Zurück');
  await expect(garden.dialog.getByRole('status').filter({ hasText: 'Gurke' })).toBeVisible();
  await garden.pressInDialog('Weiter');
  await expect(garden.dialog.getByLabel(/Breite in cm/)).toHaveValue('150');
  await garden.page.keyboard.press('Escape');
  await expect(garden.page.getByText('Das ist ein Beispiel')).toBeVisible();
});

test('passt etwas nicht hinein, steht der Grund da, bevor das Beet angelegt wird', async ({ garden }) => {
  await garden.press('Eigenes Beet anlegen');
  await choose(garden, 'Zucchini');
  await garden.pressInDialog('Weiter');
  await garden.dialog.getByLabel('Topf, Kübel oder Balkonkasten').check();
  await garden.touch(garden.dialog.getByRole('button', { name: /^Kleiner Topf/ }));
  await garden.pressInDialog('Wachsen lassen');
  await expect(garden.dialog.getByRole('heading', { name: 'Passt hier nicht hinein' })).toBeVisible();
  await garden.pressInDialog('Anders wählen');
  await expect(garden.dialog.getByText('Was isst du gern?')).toBeVisible();
});
