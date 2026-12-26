import { expect } from '@playwright/test';
import { test } from './gardenPage';

test('eingetragene Samen verschwinden von der Einkaufsliste', async ({ garden }) => {
  await garden.createBed('Testbeet');
  await garden.press('Plan');
  await garden.touch(garden.cell(1, 1));
  await garden.plantFirstMatch('Buschbohne');

  await garden.press('Mein Garten');
  await garden.pressInDialog('Samen eintragen');
  await garden.dialog.getByLabel('Wovon sind die Samen?').selectOption({ label: 'Buschbohne' });
  await garden.dialog.getByLabel('Aus welchem Jahr?').fill('2024');
  await garden.pressInDialog('Speichern');

  await expect(garden.dialog.getByText('Lieber vorher testen. Halten höchstens bis 2028.')).toBeVisible();
  await expect(garden.dialog.getByText('So testest du ältere Samen')).toBeVisible();
  await garden.pressInDialog('Schließen');
  await garden.reload();

  await garden.press('Einkaufen und Drucken');
  await expect(garden.dialog.getByRole('heading', { name: 'Samen, die du schon hast' })).toBeVisible();
  await expect(garden.dialog.getByRole('heading', { name: 'Samen', exact: true })).toHaveCount(0);
  await garden.pressInDialog('Schließen');

  await garden.press('Mein Garten');
  await garden.pressInDialog('Samen ansehen');
  await garden.pressInDialog('Buschbohne von 2024 ändern');
  await garden.pressInDialog('Samen löschen');
  await expect(garden.dialog).toBeHidden();
});
