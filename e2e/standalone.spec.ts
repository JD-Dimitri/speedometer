import { expect, test } from '@playwright/test';
import { readFile } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';
import { resolve } from 'node:path';
const file = resolve('dist-standalone/index.html'), url = pathToFileURL(file).href;

test('fichier unique : démarre et mesure en démonstration', async ({ page }) => {
  await page.goto(url); await page.selectOption('#source', 'demo'); await page.click('#start');
  await expect(page.locator('#tag')).toHaveText('SIMULATION'); await expect(page.locator('#map canvas')).toBeVisible();
});
test('fichier unique : aucun module, aucune dépendance à un autre fichier', async () => {
  const html = await readFile(file, 'utf8');
  expect(html).not.toContain('type="module"'); expect(html).not.toMatch(/<(script|link)[^>]+(src|href)=/);
});
test('fichier : le refus du GPS est expliqué sur la carte', async ({ page }) => {
  await page.addInitScript(() => { navigator.geolocation.watchPosition = (_, ko) => { setTimeout(() => ko?.({ code: 1 } as GeolocationPositionError), 50); return 1; }; });
  await page.goto(url); await expect(page.locator('#maphelp')).toContainText('ouverte comme un fichier');
});
test('visionneuse qui interdit les tâches de fond : le compteur marche sans carte', async ({ page }) => {
  await page.addInitScript(() => { URL.createObjectURL = () => { throw Error('interdit'); }; });
  await page.goto(url); await page.selectOption('#source', 'demo'); await page.click('#start');
  await expect(page.locator('#tag')).toHaveText('SIMULATION'); await expect(page.locator('#mapinfo')).toContainText('ne peut pas s’afficher');
});
test.describe('visionneuse sans script', () => {
  test.use({ javaScriptEnabled: false });
  test('explique comment ouvrir le fichier, au lieu d’un écran blanc', async ({ page }) => {
    await page.goto(url); await expect(page.locator('body')).toContainText('Ouvrir avec');
  });
});
