import { expect, test as base, type Page } from '@playwright/test';
import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

// Prérequis : npm run build:v3. Les pages sont servies sous localhost pour que le GPS du navigateur soit permis.
const PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==', 'base64');
const test = base.extend<{ errors: string[] }>({
  errors: [async ({ page, context }, use) => {
    const errors: string[] = []; page.on('pageerror', (e) => errors.push(e.message));
    await context.route('https://tile.openstreetmap.org/**', (r) => r.fulfill({ contentType: 'image/png', body: PNG, headers: { 'access-control-allow-origin': '*' } }));
    await page.route('**/v3.html', async (r) => r.fulfill({ contentType: 'text/html', body: await readFile('dist-v3/index.html') }));
    await page.route('**/hote.html', async (r) => r.fulfill({ contentType: 'text/html', body: `<!doctype html><meta name="viewport" content="width=device-width"><style>button{color:lime!important}</style><button id="hote">Hôte</button><div id="a" style="width:340px"></div><script>${await readFile('dist-module/speedometer-vol.js', 'utf8')}</script>` }));
    await use(errors); expect(errors).toEqual([]);
  }, { auto: true }],
});
// Le mode hors ligne de la V1 répondrait à la place des pages de test.
test.use({ serviceWorkers: 'block' });
const fakeGps = (page: Page) => page.addInitScript(() => {
  let ok: PositionCallback | null = null; const w = window as unknown as Record<string, unknown>;
  w.asked = 0;
  navigator.geolocation.watchPosition = (a) => { ok = a; (w.asked as number)++; return 1; };
  navigator.geolocation.clearWatch = () => { ok = null; };
  w.go = (v: number, climb = 0) => { for (let i = 0; i < 20; i++) ok?.({ timestamp: 1e12 + i * 1000, coords: { latitude: 48 + i * v / 111195, longitude: 2, accuracy: 5, altitude: 3000 + i * climb, altitudeAccuracy: 5, heading: 0, speed: v } } as GeolocationPosition); };
});
const go = (page: Page, v: number, climb = 0) => page.evaluate(([x, y]) => (window as unknown as { go(v: number, c: number): void }).go(x!, y!), [v, climb]);

test('véhicules volants seulement, avion par défaut, choix retenu', async ({ page }) => {
  await fakeGps(page); await page.goto('/v3.html'); await expect(page.locator('h1')).toHaveText('SPEEDOMETER Vol');
  await expect(page.locator('#vehicles button')).toHaveText(['Avion', 'Hélicoptère', 'Drone', 'Fusée']); await expect(page.locator('[data-k=plane]')).toHaveAttribute('aria-checked', 'true');
  await page.focus('[data-k=plane]'); await page.keyboard.press('ArrowRight'); await expect(page.locator('[data-k=heli]')).toBeFocused(); await page.reload(); await expect(page.locator('[data-k=heli]')).toHaveAttribute('aria-checked', 'true');
});
test('vol : nœuds, pieds, montée, enregistrement, export', async ({ page }) => {
  await fakeGps(page); await page.goto('/v3.html'); await page.click('#start'); await go(page, 100);
  await expect(page.locator('#big')).toHaveText('194'); await expect(page.locator('#r-alt')).toHaveText(/9.843 ft/); await expect(page.locator('#r-dist')).toHaveText('1,90 km');
  expect((await page.locator('#r-alt').boundingBox())!.y).toBeLessThan((await page.locator('#r-dist').boundingBox())!.y);
  await page.click('#start'); await expect(page.locator('#trips li')).toHaveCount(1);
  const [d] = await Promise.all([page.waitForEvent('download'), page.getByLabel('Exporter ce trajet').selectOption('gpx')]); expect(await readFile(await d.path(), 'utf8')).toContain('<ele>3000.0</ele>');
});
test('les trajets non volants de la V1 ne sont pas listés', async ({ page }) => {
  await fakeGps(page); await page.goto('/'); await page.click('#start'); await go(page, 20); await page.click('#start');
  await expect(page.locator('#trips li')).toHaveCount(1); await page.goto('/v3.html'); await expect(page.locator('#trips .empty')).toBeVisible(); await expect(page.locator('#distances li')).toHaveCount(0);
});
for (const [w, h, scheme] of [[360, 740, 'light'], [390, 844, 'dark'], [1366, 768, 'light']] as const) test(`mise en page ${w} px`, async ({ page }) => {
  await page.setViewportSize({ width: w, height: h }); await page.emulateMedia({ colorScheme: scheme }); await page.goto('/v3.html'); await page.selectOption('#source', 'demo'); await page.click('#start');
  for (const k of ['plane', 'heli', 'drone', 'rocket']) {
    await page.click(`[data-k=${k}]`); await expect(page.locator('#tag')).toHaveText('SIMULATION'); await page.waitForTimeout(k === 'plane' ? 5000 : 200);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    expect(await page.locator('.vehicles button').evaluateAll((a) => a.every((e) => e.scrollWidth <= e.clientWidth + 1))).toBe(true);
    if (k === 'plane') await page.screenshot({ path: `test-results/shots/v3-${w}.png` });
  }
});
test('module : mesure de l’hôte, aucune demande de GPS, démontage', async ({ page }) => {
  await fakeGps(page); await page.goto('/hote.html');
  const r = await page.evaluate(() => {
    const S = (window as unknown as { SPEEDOMETER_VOL: typeof import('../src/v3/module') }).SPEEDOMETER_VOL, a = S.monter(document.querySelector('#a')!, { appareil: 'avion', nom: 'A320' });
    for (let i = 0; i <= 50; i++) a.mesurer({ t: i / 5, indiquee: 185.2, sol: 150, mach: 0.55, altitude: 3048, verticale: 0, cap: 90, limite: 180, pause: i === 50 });
    Object.assign(window, { a }); return a.bilan();
  });
  expect(r.distance).toBeCloseTo(150 * 9.8, 5); await expect(page.locator('#a [data-e=big]')).toHaveText('360'); await expect(page.locator('#a .sv')).toHaveClass(/sv-alert/); await expect(page.locator('#a [data-e=alt]')).toHaveText(/10.000 ft/);
  await page.screenshot({ path: 'test-results/shots/v3-module.png', fullPage: true });
  expect(await page.evaluate(() => (window as unknown as { asked: number }).asked)).toBe(0);
  await page.evaluate(() => (window as unknown as { a: { demonter(): void } }).a.demonter()); await expect(page.locator('#a > *')).toHaveCount(0);
});
test('fichier unique : ouvert directement, sans module ni dépendance', async ({ page }) => {
  const html = await readFile('dist-v3/index.html', 'utf8'); expect(html).not.toContain('type="module"'); expect(html).not.toMatch(/<(script|link)[^>]+(src|href)=/);
  await page.goto(pathToFileURL(resolve('dist-v3/index.html')).href); await page.selectOption('#source', 'demo'); await page.click('#start'); await expect(page.locator('#tag')).toHaveText('SIMULATION');
});
