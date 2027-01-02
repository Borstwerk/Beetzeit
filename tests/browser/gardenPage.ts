import { expect, test as base, type Locator, type Page } from '@playwright/test';

const BUILT_PAGE = new URL('../../dist/Beetzeit.html', import.meta.url).href;
/** Jeder Lauf sieht denselben Tag, und im April steht schon etwas im Beet. */
const TODAY = new Date('2027-04-15T10:00:00');

/**
 * So meldet WebKit, dass es eine neue Größe erst im nächsten Bild weitergibt, etwa beim Öffnen eines Geschenks. Darauf
 * warten `gardenScene.ts` und `planPanning.ts` ohnehin, es geht also nichts verloren.
 */
const DELAYED_MEASUREMENT = 'ResizeObserver loop completed with undelivered notifications.';

interface Box {
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
}

/** Öffnet Beetzeit und achtet bis zum Ende des Tests auf Fehler und Netzabrufe. */
export const test = base.extend<{ garden: GardenPage }>({
  garden: async ({ page, hasTouch }, use) => {
    const problems = watchForProblems(page);
    await page.clock.setFixedTime(TODAY);
    const garden = new GardenPage(page, hasTouch);
    await garden.open();
    await use(garden);
    expect(problems, 'Fehler in der Konsole oder Abrufe aus dem Netz').toEqual([]);
  },
});

function watchForProblems(page: Page): readonly string[] {
  const problems: string[] = [];
  const report = (text: string): number => problems.push(`${text} (${fileOf(page.url())})`);
  page.on('pageerror', ({ message }) => {
    if (message !== DELAYED_MEASUREMENT) report(message);
  });
  page.on('console', (message) => {
    if (message.type() === 'error') report(message.text());
  });
  // Nachgestellte Antworten zählen nicht: Sie sind im Test ausdrücklich erlaubt.
  void page.route(/^https?:/, (route) => {
    problems.push(`Netzabruf: ${route.request().url()}`);
    return route.abort();
  });
  return problems;
}

/** Manche Tests öffnen mehrere Dateien. */
function fileOf(address: string): string {
  return address.split('/').pop() ?? address;
}

/** Was Nutzer auf der Seite tun, in ihren Worten statt in Selektoren. */
export class GardenPage {
  readonly dialog: Locator;
  /** Die Pflanzen im Plan. */
  readonly tiles: Locator;
  /** Die aufgezogene Fläche im Plan. */
  readonly pickedArea: Locator;

  constructor(
    readonly page: Page,
    private readonly hasTouch: boolean,
  ) {
    this.dialog = page.getByRole('dialog');
    this.tiles = page.locator('.plan-tile:visible');
    this.pickedArea = page.locator('.plan-highlight');
  }

  async open(): Promise<void> {
    await this.page.goto(BUILT_PAGE);
    await this.waitForPicture();
  }

  async reload(): Promise<void> {
    await this.page.reload();
    await this.waitForPicture();
  }

  /** Drückt einen Knopf auf der Seite, auf dem Handy mit dem Finger. */
  async press(name: string): Promise<void> {
    await this.touch(this.page.getByRole('button', { name, exact: true }).first());
  }

  async pressInDialog(name: string): Promise<void> {
    await this.touch(this.dialog.getByRole('button', { name, exact: true }));
  }

  async createBed(name: string): Promise<void> {
    await this.startEmptyBed();
    await this.openMoreFields();
    await this.dialog.getByLabel('Name').fill(name);
    await this.pressInDialog('Anlegen');
    // Das Fenster ist einen Moment früher zu, als das Beet angelegt und gespeichert ist.
    await expect(this.page.locator('option', { hasText: name })).toBeAttached();
  }

  /** Öffnet das neue Beet und lässt die Lieblinge aus, dann bleibt es leer. */
  async startEmptyBed(): Promise<void> {
    await this.press('Eigenes Beet anlegen');
    await this.pressInDialog('Lieber selbst pflanzen');
  }

  async openMoreFields(): Promise<void> {
    await this.touch(this.dialog.getByText('Mehr angeben, wenn du magst'));
  }

  /** Übernimmt einen vorgeschlagenen Plan und überspringt den Film, der dann läuft. */
  async acceptPlan(): Promise<void> {
    await this.pressInDialog('So anlegen');
    await this.pressInDialog('Überspringen');
    await this.pressInDialog('Zu meinem Beet');
  }

  /** Feld im Plan, gezählt ab 1 wie in seiner Beschriftung. */
  cell(row: number, column: number): Locator {
    return this.page.getByRole('button', { name: `Reihe ${row}, Feld ${column}, frei`, exact: true });
  }

  async touch(target: Locator): Promise<void> {
    await (this.hasTouch ? target.tap() : target.click());
  }

  /** Pflanzt den ersten Vorschlag auf die gewählte Fläche. */
  async plantFirstMatch(search: string): Promise<void> {
    const planted = await this.tiles.count();
    await this.page.getByLabel('Pflanze suchen').fill(search);
    await this.touch(this.page.locator('.suggestion:enabled').first());
    await expect(this.tiles).toHaveCount(planted + 1);
  }

  /** Zieht mit gedrückter Taste und lässt noch nicht los. */
  async startDrag(from: Locator, to: Locator): Promise<void> {
    await from.scrollIntoViewIfNeeded();
    const start = centerOf(await boxOf(from));
    const end = centerOf(await boxOf(to));
    await this.page.mouse.move(start.x, start.y);
    await this.page.mouse.down();
    await this.page.mouse.move(end.x, end.y, { steps: 12 });
  }

  async drop(): Promise<void> {
    await this.page.mouse.up();
  }

  private async waitForPicture(): Promise<void> {
    await expect(this.page.locator('canvas')).toBeVisible();
  }
}

export async function boxOf(target: Locator): Promise<Box> {
  const box = await target.boundingBox();
  if (!box) throw new Error(`Nicht zu sehen: ${target.toString()}`);
  return box;
}

function centerOf({ x, y, width, height }: Box): { readonly x: number; readonly y: number } {
  return { x: x + width / 2, y: y + height / 2 };
}
