import { spawn, spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { expect, test } from '@playwright/test';

const SCRIPT = fileURLToPath(import.meta.resolve('../../tools/zip/handy.ps1'));
const PAGE = fileURLToPath(import.meta.resolve('../../dist/Beetzeit.html'));

test('der Zusatz fürs WLAN zeigt Beetzeit und sonst nichts', async ({ page, request, isMobile }) => {
  test.skip(!isMobile, 'Gedacht ist er nur fürs Handy.');
  test.skip(spawnSync('pwsh', ['-v']).error !== undefined, 'Dafür muss PowerShell installiert sein.');
  const server = spawn('pwsh', ['-NoProfile', '-File', SCRIPT, '-Page', PAGE, '-FirstPort', '18080']);
  try {
    const address = await announcedAddress(server);
    await page.goto(address);
    await expect(page.locator('canvas')).toBeVisible();
    await page.getByRole('button', { name: 'Eigenes Beet anlegen' }).tap();
    await page.getByRole('dialog').getByRole('button', { name: 'Lieber selbst pflanzen' }).tap();
    await page.getByRole('dialog').getByRole('button', { name: 'Anlegen', exact: true }).tap();
    // Gespeichert wird, sobald der Dialog zu ist.
    await expect(page.getByRole('dialog')).toBeHidden();
    await page.reload();
    await expect(page.locator('canvas')).toBeVisible();
    await expect(page.getByText('Das ist ein Beispiel')).toHaveCount(0);

    expect((await request.get(`${address}/Anleitung.txt`)).status()).toBe(404);
    expect((await request.post(address)).status()).toBe(404);
  } finally {
    server.kill();
  }
});

/** Die Adresse, die auch der Nutzer im Fenster liest. */
function announcedAddress(server) {
  return new Promise((resolve, reject) => {
    let output = '';
    server.stdout.setEncoding('utf8').on('data', (chunk) => {
      output += chunk;
      const [address] = /http:\/\/[\d.]+:\d+/.exec(output) ?? [];
      if (address) resolve(address);
    });
    server.on('exit', () => {
      reject(new Error(`Beendet: ${output}`));
    });
  });
}
