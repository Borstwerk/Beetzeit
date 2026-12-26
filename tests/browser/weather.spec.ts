import { expect } from '@playwright/test';
import { test, type GardenPage } from './gardenPage';

const SERVICE = 'https://api.open-meteo.com/**';
const COLD_NIGHTS = {
  daily: {
    time: ['2027-04-15', '2027-04-16', '2027-04-17', '2027-04-18'],
    temperature_2m_min: [6, 5, -2, 4],
    precipitation_sum: [12, 8, 0, 0],
  },
};
const MILD_AUTUMN = {
  daily: {
    time: ['2027-10-05', '2027-10-06', '2027-10-07', '2027-10-08'],
    temperature_2m_min: [9, 8, 7, 8],
    precipitation_sum: [0, 0, 0, 0],
  },
};

test('nach dem Einschalten warnt das Wetter vor Frost und nennt Regen', async ({ garden }) => {
  const asked: string[] = [];
  await garden.page.route(SERVICE, (route) => {
    asked.push(route.request().url());
    return route.fulfill({ json: COLD_NIGHTS, headers: { 'Access-Control-Allow-Origin': '*' } });
  });
  await plantPotatoes(garden);
  await choosePlace(garden);
  expect(asked).toEqual([]);

  await garden.press('Vor Frost warnen lassen');
  await expect(garden.dialog.getByText('auf rund zehn Kilometer gerundet')).toBeVisible();
  await garden.pressInDialog('Einschalten');
  await expect(garden.page.getByText('Am Samstag, 17. April, sinkt es auf −2')).toBeVisible();
  await expect(garden.page.getByText('etwa 20 Liter Regen')).toBeVisible();
  await expect(garden.page.getByRole('link', { name: 'Wetterdaten von Open-Meteo.com' })).toBeVisible();

  await garden.reload();
  await expect(garden.page.getByText('Achtung, Frost')).toBeVisible();
  expect(asked).toHaveLength(2);

  await garden.press('Wetter ausschalten');
  await garden.reload();
  await expect(garden.page.getByRole('button', { name: 'Vor Frost warnen lassen' })).toBeVisible();
  expect(asked).toHaveLength(2);
});

test('im Herbst ist die Warnung zu sehen, obwohl schon das nächste Jahr offen ist', async ({ garden }) => {
  await garden.page.clock.setFixedTime(new Date('2027-10-05T10:00:00'));
  await garden.page.route(SERVICE, (route) =>
    route.fulfill({ json: MILD_AUTUMN, headers: { 'Access-Control-Allow-Origin': '*' } }),
  );
  await garden.reload();
  await garden.createBed('Testbeet');
  await garden.reload();
  await expect(garden.page.locator('.year')).toHaveText('2028');

  await choosePlace(garden);
  await garden.press('Vor Frost warnen lassen');
  await garden.pressInDialog('Einschalten');
  await expect(garden.page.getByText('In den nächsten Tagen ist kein Frost angesagt.')).toBeVisible();
});

test('ohne Antwort vom Wetterdienst geht alles andere weiter', async ({ garden }) => {
  await garden.page.route(SERVICE, (route) =>
    route.fulfill({ json: { error: true }, headers: { 'Access-Control-Allow-Origin': '*' } }),
  );
  await garden.createBed('Testbeet');
  await choosePlace(garden);
  await garden.press('Vor Frost warnen lassen');
  await garden.pressInDialog('Einschalten');
  await expect(garden.page.getByText('Das Wetter lässt sich gerade nicht abrufen.')).toBeVisible();
  await garden.press('Plan');
  await garden.touch(garden.cell(1, 1));
  await garden.plantFirstMatch('Möhre');
});

async function plantPotatoes(garden: GardenPage): Promise<void> {
  await garden.createBed('Testbeet');
  await garden.press('Plan');
  await garden.touch(garden.cell(1, 1));
  await garden.plantFirstMatch('Kartoffel');
  await garden.press('Alle Pflanzen');
}

async function choosePlace(garden: GardenPage): Promise<void> {
  await garden.press('Ort wählen');
  await garden.dialog.getByLabel('Ort suchen').fill('Aalen');
  await garden.pressInDialog('Übernehmen');
  await expect(garden.dialog).toBeHidden();
}
