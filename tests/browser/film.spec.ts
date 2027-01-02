import { expect } from '@playwright/test';
import { test, type GardenPage } from './gardenPage';

async function planSummerBed(garden: GardenPage): Promise<void> {
  await garden.createBed('Testbeet');
  await garden.press('Plan vorschlagen lassen');
  await garden.dialog.getByText('Keine Idee? Such dir eine aus').click();
  await garden.dialog.getByRole('button', { name: /Sommerbeet/ }).click();
  await garden.pressInDialog('Plan vorschlagen');
  await garden.pressInDialog('So anlegen');
}

const DATE = '.date-plate > span:first-child';

test('nach dem ersten Plan läuft der Film und nennt am Ende die erste Aufgabe', async ({ garden }) => {
  await planSummerBed(garden);
  await expect(garden.dialog.getByText('Testbeet')).toBeVisible();
  await expect(garden.page.locator('.panel')).toBeHidden();
  await expect(garden.page.locator('.timeline')).toBeHidden();

  await garden.pressInDialog('Überspringen');
  await expect(garden.dialog.getByRole('heading', { name: 'Das wird dein Jahr.' })).toBeFocused();
  await expect(garden.dialog.getByText(/geht es los: .+/)).toBeVisible();
  await expect(garden.dialog.getByText(/Die erste Ernte kommt etwa am/)).toBeVisible();
  const finale = await garden.page.locator(DATE).textContent();

  await garden.pressInDialog('Zu meinem Beet');
  await expect(garden.dialog).toBeHidden();
  await expect(garden.page.locator('.panel')).toBeVisible();
  await expect(garden.page.locator(DATE)).toHaveText(finale ?? '');
  await garden.press('Rückgängig');
  await expect(garden.page.getByText('Was isst du gern?')).toBeVisible();
});

test('der Film lässt sich mit Escape verlassen und noch einmal ansehen', async ({ garden }) => {
  await planSummerBed(garden);
  await expect(garden.dialog.getByText('Testbeet')).toBeVisible();
  await garden.page.keyboard.press('Escape');
  await expect(garden.dialog).toBeHidden();

  await garden.press('Ein Jahr weiter');
  await garden.press('Ein Jahr zurück');
  const before = await garden.page.locator(DATE).textContent();
  await garden.press('Film ansehen');
  await garden.pressInDialog('Überspringen');
  await garden.pressInDialog('Noch einmal ansehen');
  await expect(garden.dialog.getByText('Testbeet')).toBeVisible();
  await garden.page.keyboard.press('Escape');
  await expect(garden.page.locator(DATE)).toHaveText(before ?? '');
  await expect(garden.page.getByRole('button', { name: 'Film ansehen' })).toBeFocused();
});

test('im Beispiel führt der Film zum eigenen Beet', async ({ garden }) => {
  await garden.press('Film ansehen');
  await garden.pressInDialog('Überspringen');
  await expect(garden.dialog.getByText('Das war ein Beispiel.')).toBeVisible();
  await garden.pressInDialog('Eigenes Beet anlegen');
  await expect(garden.dialog.getByRole('heading', { name: 'Neues Beet' })).toBeVisible();
});

test.describe('mit Bewegung', () => {
  test.use({ contextOptions: { reducedMotion: 'no-preference' } });

  test('läuft das Jahr von selbst weiter', async ({ garden }) => {
    await garden.press('Film ansehen');
    const first = await garden.page.locator(DATE).textContent();
    await expect(garden.page.locator(DATE)).not.toHaveText(first ?? '', { timeout: 10_000 });
    await garden.pressInDialog('Überspringen');
    await garden.pressInDialog('Schließen');
    await expect(garden.page.locator('.panel')).toBeVisible();
  });
});
