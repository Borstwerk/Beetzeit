import { expect } from '@playwright/test';
import { expectNothingCutOff } from './cutOff';
import { test, type GardenPage } from './gardenPage';

test('Ansichten passen auf das Handy', async ({ garden }) => {
  for (const view of ['Garten', 'Boden', 'Plan', 'Beet', 'Heute']) {
    await garden.press(view);
    await expectNothingCutOff(garden, view);
  }
});

test('Dialoge zum Garten passen auf das Handy', async ({ garden }) => {
  await expectDialogFits(garden, 'Neues Beet', 'Eigenes Beet anlegen');
  await garden.startEmptyBed();
  await expectNothingCutOff(garden, 'Größe');
  await garden.openMoreFields();
  await expectNothingCutOff(garden, 'Mehr angeben');
  await garden.page.keyboard.press('Escape');
  await garden.createBed('Testbeet');
  await expectDialogFits(garden, 'Wo liegt dein Garten?', 'Ort wählen');
  await expectDialogFits(garden, 'Mein Garten', 'Mein Garten');
  await expectDialogFits(garden, 'Was sollte man wissen?', 'Mein Garten', 'Etwas festhalten');
  await expectDialogFits(garden, 'Garten verschenken', 'Mein Garten', 'Garten verschenken');
  await expectDialogFits(garden, 'Eigene Pflanze', 'Mein Garten', 'Eigene Pflanze anlegen');
  await expectDialogFits(garden, 'Dein Garten von oben', 'Mein Garten', 'Beete, Haus und Bäume anordnen');
});

test('Tagebuch, Drucken und Termine passen auf das Handy', async ({ garden }) => {
  await garden.createBed('Testbeet');
  await garden.press('Plan');
  await garden.touch(garden.cell(1, 1));
  await garden.plantFirstMatch('Kopfsalat');

  await expectDialogFits(garden, 'Ins Tagebuch schreiben', 'Ernte oder Notiz eintragen');
  await garden.press('Alle Pflanzen');
  await expectDialogFits(garden, 'Neue Aufgabe', 'Eigene Aufgaben');
  await expectDialogFits(garden, 'Was koche ich am 15. Juni?', 'Was kann ich kochen?');
  await expectDialogFits(garden, 'Einkaufen und Drucken 2027', 'Einkaufen und Drucken');
  await expectDialogFits(garden, 'Ich fahre weg', 'Ich fahre weg');
  await expectDialogFits(garden, 'Termine 2027 für deinen Kalender', 'Termine in den Kalender');
});

/** Öffnet einen Dialog, bei Bedarf über einen anderen, prüft ihn und schließt ihn wieder. */
async function expectDialogFits(
  garden: GardenPage,
  title: string,
  opener: string,
  buttonInside?: string,
): Promise<void> {
  await garden.press(opener);
  if (buttonInside) await garden.pressInDialog(buttonInside);
  await expect(garden.page.getByRole('dialog', { name: title, exact: true })).toBeVisible();
  await expectNothingCutOff(garden, title);
  await garden.page.keyboard.press('Escape');
  await expect(garden.dialog).toBeHidden();
}
