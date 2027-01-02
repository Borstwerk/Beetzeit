import { expect, type Page } from '@playwright/test';
import { test } from './gardenPage';

interface Spoken {
  readonly text: string;
  readonly voice: string;
}

/** Testbrowser haben keine Stimmen. Diese hier sprechen sofort und merken sich, was sie gesagt haben. */
async function giveVoices(page: Page, names: readonly string[], sayForever = false): Promise<void> {
  await page.addInitScript(
    ([voiceNames, isEndless]) => {
      const all = [
        { name: 'Dienst im Internet', lang: 'de-DE', localService: false, default: true },
        { name: 'English', lang: 'en-US', localService: true, default: false },
        { name: 'Stimme auf dem Gerät', lang: 'de-DE', localService: true, default: false },
      ];
      const spoken: Spoken[] = [];
      class Utterance extends EventTarget {
        voice?: { name: string };
        constructor(readonly text: string) {
          super();
        }
      }
      let current: Utterance | undefined;
      const synthesis = Object.assign(new EventTarget(), {
        getVoices: () => all.filter(({ name }) => voiceNames.includes(name)),
        speak: (utterance: Utterance) => {
          current = utterance;
          spoken.push({ text: utterance.text, voice: utterance.voice?.name ?? '' });
          if (!isEndless) queueMicrotask(() => utterance.dispatchEvent(new Event('end')));
        },
        // Wie in Firefox: Ein Abbruch sieht aus wie ein gewöhnliches Ende.
        cancel: () => current?.dispatchEvent(new Event('end')),
      });
      Object.defineProperty(window, 'speechSynthesis', { value: synthesis });
      Object.defineProperty(window, 'SpeechSynthesisUtterance', { value: Utterance });
      Object.assign(window, { spoken });
    },
    [names, sayForever] as const,
  );
  await page.reload();
}

function spokenIn(page: Page): Promise<readonly Spoken[]> {
  return page.evaluate(() => (window as unknown as { spoken: readonly Spoken[] }).spoken);
}

test('„Heute“ und die Anleitung lassen sich vorlesen, mit einer Stimme vom Gerät', async ({ garden }) => {
  const { page } = garden;
  await giveVoices(page, ['Dienst im Internet', 'English', 'Stimme auf dem Gerät']);
  await garden.press('Heute');
  await garden.press('Vorlesen');
  const today = await spokenIn(page);
  expect(today[0]?.text).toBe('Donnerstag, 15. April');
  expect(new Set(today.map(({ voice }) => voice))).toEqual(new Set(['Stimme auf dem Gerät']));

  await garden.touch(page.locator('.today .agenda-task').first());
  await garden.pressInDialog('Vorlesen');
  const guide = (await spokenIn(page)).slice(today.length).map(({ text }) => text);
  expect(guide).toContain('So geht’s');
  expect(guide.join(' ')).not.toMatch(/\d (cm|m|g)\b|Geprüft|Vorlesen/);
  await expect(garden.dialog.getByRole('button', { name: 'Vorlesen', exact: true })).toBeVisible();
});

test('Vorlesen hört auf, wenn man es anhält oder das Fenster schließt', async ({ garden }) => {
  const { page } = garden;
  await giveVoices(page, ['Stimme auf dem Gerät'], true);
  await garden.press('Heute');
  await garden.press('Vorlesen');
  await garden.press('Nicht mehr vorlesen');
  expect(await spokenIn(page)).toHaveLength(1);

  await garden.touch(page.locator('.today .agenda-task').first());
  await garden.pressInDialog('Vorlesen');
  await garden.pressInDialog('Alles klar');
  expect(await spokenIn(page)).toHaveLength(2);
});

test('ohne deutsche Stimme auf dem Gerät gibt es keinen Knopf', async ({ garden }) => {
  await giveVoices(garden.page, ['Dienst im Internet', 'English']);
  await garden.press('Heute');
  await expect(garden.page.getByText('Muss ich gießen?')).toBeVisible();
  await expect(garden.page.getByRole('button', { name: 'Vorlesen' })).toHaveCount(0);
});

test('in der Küche liest es vor, was reif ist und was daraus wird', async ({ garden }) => {
  const { page } = garden;
  await page.clock.setFixedTime(new Date('2027-08-20T10:00:00'));
  await giveVoices(page, ['Stimme auf dem Gerät']);
  await garden.press('Heute');
  await garden.press('Was koche ich heute?');
  await garden.pressInDialog('Vorlesen');
  const spoken = (await spokenIn(page)).map(({ text }) => text);
  expect(spoken).toContain('Tomate');
  expect(spoken).toContain('Tomatensalat, Aus deinem Garten: Tomate, Basilikum');
  expect(spoken).not.toContain('Schließen');
});
