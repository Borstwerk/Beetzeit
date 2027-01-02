import { expect } from '@playwright/test';
import { test, type GardenPage } from './gardenPage';

async function plantSalad(garden: GardenPage): Promise<void> {
  await garden.createBed('Testbeet');
  await garden.press('Plan');
  await garden.touch(garden.cell(1, 1));
  await garden.plantFirstMatch('Kopfsalat');
  await garden.press('Alle Pflanzen');
  await garden.press('Eigene Aufgaben');
  await garden.dialog.getByLabel('Was ist zu tun?').fill('Gießkanne füllen');
  await garden.dialog.getByLabel('Wann?', { exact: true }).fill('2027-04-15');
  await garden.pressInDialog('Speichern');
}

test('„Heute“ zeigt den wirklichen Tag, und Abhaken lässt sich gleich zurücknehmen', async ({ garden }) => {
  await plantSalad(garden);
  const { page } = garden;
  const today = page.getByRole('region', { name: 'Donnerstag, 15. April' });
  await garden.press('Heute');
  await expect(today).toBeFocused();
  await expect(today.getByText('Muss ich gießen?')).toBeVisible();

  const box = today.getByRole('checkbox', { name: 'Erledigt: Gießkanne füllen' });
  await garden.touch(box);
  await expect(today.getByRole('heading', { name: 'Geschafft' })).toBeVisible();
  await expect(box).toBeChecked();
  await garden.touch(box);
  await expect(today.getByRole('heading', { name: 'Geschafft' })).toHaveCount(0);
  await garden.touch(box);
  // Der gleichnamige Knopf im Kopf der Seite ist gerade verdeckt.
  await garden.touch(page.locator('.toast').getByRole('button', { name: 'Rückgängig' }));
  await expect(box).not.toBeChecked();

  await garden.press('Ernte oder Notiz aufschreiben');
  await garden.dialog.getByLabel('Was gibt es Neues?').fill('Erste Schnecke');
  await garden.pressInDialog('Speichern');
  await expect(page.getByText('Im Tagebuch gespeichert.')).toBeInViewport();
});

test('die Zurück-Taste und Escape führen aus „Heute“ heraus, Neuladen nicht', async ({ garden }) => {
  const { page } = garden;
  const today = page.locator('.today');
  const opener = page.getByRole('button', { name: 'Heute', exact: true });
  await garden.press('Heute');
  await expect(today).toBeVisible();
  await page.goBack();
  await expect(today).toBeHidden();
  await expect(opener).toBeFocused();

  await garden.press('Heute');
  await page.reload();
  await expect(today).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(today).toBeHidden();
  // Die Adresse ändert sich erst kurz nach der Ansicht, denn der Weg zurück läuft im Hintergrund.
  await expect(page).toHaveURL(/^[^#]*$/);
  await opener.click();
  await garden.press('Schließen');
  await expect(today).toBeHidden();
});

test('von „Heute“ geht es zur Anleitung und zur Stelle im Beet', async ({ garden }) => {
  const { page } = garden;
  await garden.press('Heute');
  await expect(page.getByText('Das sind die Aufgaben aus dem Beispiel.')).toBeVisible();
  await garden.touch(page.locator('.today .agenda-task').first());
  await expect(garden.dialog.getByRole('heading', { name: 'So geht’s' })).toBeVisible();
  await garden.pressInDialog('Im Beet zeigen');
  await expect(page.locator('.today')).toBeHidden();
  await expect(page.locator('.plant-header')).toBeVisible();
});
