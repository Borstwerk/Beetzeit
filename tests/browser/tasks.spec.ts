import { expect } from '@playwright/test';
import { test } from './gardenPage';

test('eine eigene Aufgabe lässt sich eintragen, abhaken und löschen', async ({ garden }) => {
  await garden.createBed('Testbeet');
  await garden.press('Plan');
  await garden.touch(garden.cell(1, 1));
  await garden.plantFirstMatch('Kopfsalat');
  // Ein neues Beet zeigt sich im Sommer. Nach dem Neuladen gilt wieder der heutige Tag.
  await garden.reload();

  await garden.press('Eigene Aufgaben');
  await garden.dialog.getByLabel('Was ist zu tun?').fill('Gießkanne füllen');
  await garden.dialog.getByLabel('Wann?', { exact: true }).fill('2027-04-17');
  await garden.dialog.getByLabel('Wie oft?').selectOption({ label: 'Jeden Samstag' });
  await garden.pressInDialog('Speichern');

  const boxes = garden.page.getByRole('checkbox', { name: 'Erledigt: Gießkanne füllen' });
  await expect(boxes).toHaveCount(2);
  await garden.touch(boxes.first());
  await garden.reload();
  await expect(boxes.first()).toBeChecked();
  await expect(boxes.last()).not.toBeChecked();

  await garden.touch(garden.page.getByRole('button', { name: /^Gießkanne füllen/ }).first());
  await garden.pressInDialog('Aufgabe löschen');
  await expect(boxes).toHaveCount(0);
});
