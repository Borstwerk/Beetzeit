import { expect } from '@playwright/test';
import { expectNothingCutOff } from './cutOff';
import { test, type GardenPage } from './gardenPage';

/** Im Juli trägt das Beispiel, und in zwei trockenen Wochen ginge viel ein. */
async function openInJuly(garden: GardenPage): Promise<void> {
  await garden.page.clock.setFixedTime(new Date('2027-07-08T10:00:00'));
  await garden.reload();
  await openFromToday(garden);
}

/** Derselbe Knopf steht auch in der Seitenleiste dahinter. */
async function openFromToday(garden: GardenPage): Promise<void> {
  await garden.press('Heute');
  await garden.touch(garden.page.locator('.today').getByRole('button', { name: 'Ich fahre weg' }));
}

test('zwei Tage genügen für die Liste und den Zettel', async ({ garden }) => {
  await openInJuly(garden);
  const { dialog } = garden;
  await expect(dialog.getByLabel('Wann fährst du los?')).toHaveValue('2027-07-15');
  await expect(dialog.getByLabel('Wann bist du zurück?')).toHaveValue('2027-07-29');
  await expect(dialog.getByText('Gieß am Tag der Abreise alles gründlich.')).toBeVisible();
  const note = dialog.getByRole('region', { name: 'Vorschau' });
  await expect(note).toContainText('Ich bin vom 15. Juli bis zum 29. Juli weg.');
  await expect(note).toContainText('Hochbeet am Zaun');
  await expect(note).toContainText('Iss die Bohnen nie roh');
  await garden.touch(dialog.getByText('Niemand da zum Gießen?'));
  await expect(dialog.getByRole('link', { name: /ZDFheute/ })).toBeVisible();
  await expectNothingCutOff(garden, 'Ich fahre weg');
});

test('was man behalten will, steht nicht auf dem Zettel, auch nicht nach neuen Reisetagen', async ({
  garden,
}) => {
  await openInJuly(garden);
  const { dialog } = garden;
  const harvest = dialog.locator('.print-harvest');
  await expect(harvest).toContainText('Tomate:');
  await garden.touch(dialog.getByLabel('Tomate', { exact: true }));
  await expect(harvest).not.toContainText('Tomate:');
  await expect(harvest).toContainText('Erdbeere:');

  await dialog.getByLabel('Wann bist du zurück?').fill('2027-08-05');
  await expect(dialog.getByText('bis zum 5. August weg.')).toBeVisible();
  await expect(dialog.getByLabel('Tomate', { exact: true })).not.toBeChecked();
  await expect(harvest).not.toContainText('Tomate:');
});

test('passen die Tage nicht zusammen, steht da, warum', async ({ garden }) => {
  await openInJuly(garden);
  const { dialog } = garden;
  const print = dialog.getByRole('button', { name: 'Zettel drucken' });
  await dialog.getByLabel('Wann bist du zurück?').fill('2027-07-01');
  await expect(dialog.getByRole('alert')).toHaveText('Deine Rückkehr muss nach der Abreise liegen.');
  await expect(print).toBeDisabled();
  await expect(dialog.getByRole('region', { name: 'Vorschau' })).toBeHidden();
  await dialog.getByLabel('Wann bist du zurück?').fill('2027-07-20');
  await expect(dialog.getByRole('alert')).toBeHidden();
  await expect(print).toBeEnabled();
});

test('gedruckt wird nur der Zettel', async ({ garden }) => {
  await openInJuly(garden);
  await garden.page.evaluate(() => {
    window.print = () => undefined;
  });
  await garden.pressInDialog('Zettel drucken');
  await garden.page.emulateMedia({ media: 'print' });
  const pages = garden.page.locator('.print-pages');
  await expect(pages.getByText('Danke, dass du nach meinem Garten siehst!')).toBeVisible();
  await expect(pages.getByText('Was wo wächst')).toBeVisible();
  await expect(garden.page.locator('#app')).toBeHidden();
  await expect(pages).not.toContainText('Niemand da zum Gießen?');
});

test('ein leeres Beet braucht niemanden', async ({ garden }) => {
  await garden.createBed('Testbeet');
  await openFromToday(garden);
  await expect(garden.dialog.getByText('Dein Garten braucht dich gerade nicht.')).toBeVisible();
  await expect(garden.dialog.getByText('In dieser Zeit braucht dein Garten niemanden.')).toBeVisible();
  await expect(garden.dialog.getByRole('button', { name: 'Zettel drucken' })).toBeDisabled();
});
