import { expect } from '@playwright/test';
import { boxOf, test } from './gardenPage';

test('die Führung zeigt alles und endet beim eigenen Beet', async ({ garden }) => {
  await garden.press('Zeig mir, wie es geht');
  for (const [title, target] of [
    ['So sieht ein Beet aus', undefined],
    ['Sieh dem Beet beim Wachsen zu', '.timeline'],
    ['Pflanzen setzt du im Plan', '.view-switch'],
    ['Hier steht, was zu tun ist', undefined],
  ] as const) {
    await expect(garden.dialog.getByRole('heading', { name: title })).toBeFocused();
    if (target) {
      const card = await boxOf(garden.dialog);
      const explained = await boxOf(garden.page.locator(target));
      const isBeside = explained.x >= card.x + card.width;
      expect(
        isBeside || explained.y + explained.height <= card.y || explained.y >= card.y + card.height,
      ).toBe(true);
    }
    await garden.pressInDialog('Weiter');
  }
  await garden.pressInDialog('Eigenes Beet anlegen');
  await expect(garden.dialog.getByRole('heading', { name: 'Neues Beet' })).toBeVisible();
});

test('die Führung lässt sich jederzeit mit Escape beenden', async ({ garden }) => {
  await garden.press('Zeig mir, wie es geht');
  await garden.pressInDialog('Weiter');
  await garden.page.keyboard.press('Escape');
  await expect(garden.dialog).toBeHidden();
  await expect(garden.page.locator('.tour-target')).toHaveCount(0);
});

test('wer im Beispiel etwas ausprobiert, wird weiter zum eigenen Beet eingeladen', async ({ garden }) => {
  await garden.page
    .getByRole('checkbox', { name: /Brokkoli auspflanzen/ })
    .first()
    .check();
  await garden.reload();
  await expect(garden.page.getByRole('button', { name: 'Eigenes Beet anlegen' })).toBeVisible();
  await garden.createBed('Mein erstes Beet');
  await expect(garden.page.getByText('Das ist ein Beispiel')).toHaveCount(0);
});
