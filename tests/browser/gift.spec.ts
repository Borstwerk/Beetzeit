import { expect, type TestInfo } from '@playwright/test';
import { test, type GardenPage } from './gardenPage';

const WORDS = 'Gieß nicht zu viel.';

async function plantSalad(garden: GardenPage): Promise<void> {
  await garden.createBed('Testbeet');
  await garden.press('Plan');
  await garden.touch(garden.cell(1, 1));
  await garden.plantFirstMatch('Kopfsalat');
  await garden.press('Alle Pflanzen');
}

function addressOf(path: string): string {
  return new URL(`file://${path}`).href;
}

/** Verschenkt den Garten und gibt die Adresse der Datei zurück, so wie sie beim Beschenkten liegt. */
async function giveTo(garden: GardenPage, testInfo: TestInfo): Promise<string> {
  const { dialog, page } = garden;
  await garden.press('Mein Garten');
  await garden.pressInDialog('Garten verschenken');
  await dialog.getByLabel('Für wen?').fill('Lena');
  await dialog.getByLabel('Von wem?').fill('Oma');
  await dialog.getByLabel('Ein paar Worte dazu').fill(WORDS);
  await garden.pressInDialog('Etwas aufschreiben');
  await dialog.getByLabel('Was man dem Garten nicht ansieht').fill('Hinten liegt Bauschutt.');
  await garden.pressInDialog('Speichern');
  await expect(dialog.getByLabel('Für wen?')).toHaveValue('Lena');
  const download = page.waitForEvent('download');
  await garden.pressInDialog('Geschenk speichern');
  const file = await download;
  // WebKit ersetzt Leerzeichen, und ohne Umlaute im System nennt Chromium die Datei schlicht „download“.
  expect(file.suggestedFilename()).toMatch(/^(Garten.für.Lena\.html|download)$/);
  const path = testInfo.outputPath('geschenk.html');
  await file.saveAs(path);
  return addressOf(path);
}

test('ein verschenkter Garten wird ausgepackt und lässt den eigenen in Ruhe', async ({
  garden,
}, testInfo) => {
  const { dialog, page } = garden;
  await plantSalad(garden);
  const ownPage = page.url();
  const gift = await giveTo(garden, testInfo);

  await page.goto(gift);
  await expect(dialog.getByRole('heading', { name: 'Für Lena' })).toBeVisible();
  await expect(dialog.getByText(WORDS)).toBeVisible();
  await expect(dialog.getByText('Von Oma')).toBeVisible();
  await garden.pressInDialog('Auspacken');
  await garden.pressInDialog('Überspringen');
  await expect(dialog.getByRole('heading', { name: 'Jetzt ist er deiner.' })).toBeVisible();
  await garden.pressInDialog('Gut zu wissen');
  await expect(dialog.getByText('Hinten liegt Bauschutt.')).toBeVisible();
  await expect(dialog.getByText('Von Oma')).toBeVisible();
  await garden.pressInDialog('Schließen');

  await garden.press('Mein Garten');
  await garden.pressInDialog('Testbeet ändern');
  await dialog.getByLabel('Name').fill('Lenas Beet');
  await garden.pressInDialog('Übernehmen');
  const renamed = page.locator('option', { hasText: 'Lenas Beet' });
  // Erst dann ist es gespeichert. Ohne Warten lädt der Test schneller neu, als der Dialog zugeht.
  await expect(renamed).toBeAttached();
  await garden.reload();
  await expect(dialog).toHaveCount(0);
  await expect(renamed).toBeAttached();

  await page.goto(ownPage);
  await expect(page.locator('option', { hasText: 'Testbeet' })).toBeAttached();
  await expect(page.locator('option', { hasText: 'Lenas Beet' })).toHaveCount(0);
});

test('ein Geschenk geht weiter an andere und dient als Sicherung', async ({ garden }, testInfo) => {
  const { dialog, page } = garden;
  await plantSalad(garden);
  await page.goto(await giveTo(garden, testInfo));
  await page.keyboard.press('Escape');
  await expect(dialog).toHaveCount(0);

  await garden.press('Mein Garten');
  await garden.pressInDialog('Garten verschenken');
  await dialog.getByLabel('Für wen?').fill('Mia');
  const download = page.waitForEvent('download');
  await garden.pressInDialog('Geschenk speichern');
  const file = await download;
  const path = testInfo.outputPath('weiter.html');
  await file.saveAs(path);
  await page.goto(addressOf(path));
  await expect(dialog.getByRole('heading', { name: 'Für Mia' })).toBeVisible();

  await garden.open();
  await garden.press('Mein Garten');
  // Direkt aus dem Zwischenspeicher: Im Pfad oben steht „groß“, und Umlaute liest Chromium nicht auf jedem System.
  await dialog.locator('input[type=file]').setInputFiles(await file.path());
  await garden.pressInDialog('Ersetzen');
  await expect(page.getByText('Sicherung geladen.')).toBeVisible();
});
