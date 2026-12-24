import { expect, test as base, type Page } from '@playwright/test';
import { readFile } from 'node:fs/promises';

// Prérequis : npm run build:v2. Les pages sont servies sous localhost pour que le GPS du navigateur soit permis.
const PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==', 'base64');
const test = base.extend<{ errors: string[] }>({
  errors: [async ({ page, context }, use) => {
    const errors: string[] = []; page.on('pageerror', (e) => errors.push(e.message));
    await context.route('https://tile.openstreetmap.org/**', (r) => r.fulfill({ contentType: 'image/png', body: PNG, headers: { 'access-control-allow-origin': '*' } }));
    await page.route('**/v2.html', async (r) => r.fulfill({ contentType: 'text/html', body: await readFile('dist-v2/index.html') }));
    await page.route('**/hote.html', async (r) => r.fulfill({ contentType: 'text/html', body: `<!doctype html><meta name="viewport" content="width=device-width"><style>button{color:lime!important}dl{display:none}</style><button id="hote">Hôte</button><div id="a" style="width:340px"></div><div id="b" style="width:158px"></div><script>${await readFile('dist-module/speedometer-vtc.js', 'utf8')}</script>` }));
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
  w.go = (v: number) => { for (let i = 0; i < 20; i++) ok?.({ timestamp: 1e12 + i * 1000, coords: { latitude: 48 + i * v / 111195, longitude: 2, accuracy: 5, altitude: null, altitudeAccuracy: null, heading: 0, speed: v } } as GeolocationPosition); };
});
const go = (page: Page, v: number) => page.evaluate((x) => (window as unknown as { go(v: number): void }).go(x), v);

test('voiture par défaut, autres véhicules roulants sur demande', async ({ page }) => {
  await fakeGps(page); await page.goto('/v2.html');
  await expect(page.locator('.kinds [data-k=car]')).toHaveAttribute('aria-pressed', 'true'); await expect(page.locator('.others')).toHaveCount(0);
  await page.click('#others'); await expect(page.locator('.others button')).toHaveText(['Moto', 'Vélo', 'Camion', 'Bus', 'Train']);
  await page.click('[data-k=truck]'); await page.reload(); await expect(page.locator('[data-k=truck]')).toHaveAttribute('aria-pressed', 'true');
  await page.click('[data-k=car]'); await expect(page.locator('.others')).toHaveCount(0);
});
test('trajet en voiture : mesure, alerte rapide, enregistrement', async ({ page }) => {
  await fakeGps(page); await page.goto('/v2.html'); await page.click('[data-limit="50"]'); await expect(page.locator('#dial .second')).toHaveText('Alerte à 50');
  await page.click('#start'); await go(page, 20);
  await expect(page.locator('#big')).toHaveText('72'); await expect(page.locator('.stage')).toHaveClass(/alert/); await expect(page.locator('#r-dist')).toHaveText('380 m');
  await page.click('[data-limit="80"]'); await expect(page.locator('.stage')).not.toHaveClass(/alert/);
  await page.click('[data-limit="80"]'); await expect(page.locator('#limit')).toHaveValue('');
  await expect(page.locator('#others')).toBeDisabled();
  await page.click('#start'); await expect(page.locator('#trips li')).toHaveCount(1); await expect(page.locator('#distances li')).toContainText('380 m');
});
test('les trajets non roulants de la V1 ne sont pas listés', async ({ page }) => {
  await fakeGps(page); await page.goto('/'); await page.click('#tab-volant'); await page.click('[data-k=plane]'); await page.click('#start'); await go(page, 100); await page.click('#start');
  await expect(page.locator('#trips li')).toHaveCount(1); await page.goto('/v2.html'); await expect(page.locator('#trips .empty')).toBeVisible(); await expect(page.locator('#distances li')).toHaveCount(0);
});
for (const [w, h, scheme] of [[360, 740, 'light'], [390, 844, 'dark'], [1366, 768, 'light']] as const) test(`mise en page ${w} px`, async ({ page }) => {
  await page.setViewportSize({ width: w, height: h }); await page.emulateMedia({ colorScheme: scheme }); await page.goto('/v2.html'); await page.selectOption('#source', 'demo'); await page.click('#start');
  for (const k of ['car', 'moto', 'bike', 'truck', 'bus', 'train']) {
    if (k === 'moto') await page.click('#others');
    await page.click(`[data-k=${k}]`); await expect(page.locator('#tag')).toHaveText('SIMULATION'); await page.waitForTimeout(k === 'car' ? 5000 : 200);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    // Lecture en une fois : le message d'état peut passer sur deux lignes et décaler la page entre deux mesures.
    const [max, avg, dial] = await page.evaluate(() => ['#r-max', '#r-avg', '#dial'].map((q) => { const b = document.querySelector(q)!.getBoundingClientRect(); return { x: b.x, y: b.y, width: b.width }; })) as [DOMRect, DOMRect, DOMRect];
    expect(avg.y).toBeCloseTo(max.y, 0); // deux colonnes de mesures
    if (w > 900) expect(max.x).toBeGreaterThan(dial.x + dial.width); // mesures à côté du cadran
    if (k === 'car' || k === 'bus') await page.screenshot({ path: `test-results/shots/v2-${k}-${w}.png` });
  }
});
test('module : mesure de l’hôte, styles étanches, aucune demande de GPS, démontage', async ({ page }) => {
  await fakeGps(page); await page.goto('/hote.html');
  const r = await page.evaluate(() => {
    const S = (window as unknown as { SPEEDOMETER: typeof import('../src/v2/module') }).SPEEDOMETER, a = S.monter(document.querySelector('#a')!), b = S.monter(document.querySelector('#b')!);
    for (let i = 0; i <= 50; i++) for (const m of [a, b]) m.mesurer({ t: i / 5, vitesse: 15, limite: 50 });
    Object.assign(window, { a, b }); return a.bilan();
  });
  expect(r!.distance).toBeCloseTo(150, 5); expect(r!.vitesseMoyenne).toBeCloseTo(15, 5);
  await expect(page.locator('#a #big')).toHaveText('54'); await expect(page.locator('#a .panel')).toHaveClass(/alert/); await expect(page.locator('#a #tag')).toHaveText('SIMULATEUR');
  await expect(page.locator('#a dl')).toBeVisible(); await expect(page.locator('#b dl')).toBeHidden(); await expect(page.locator('#b #big')).toBeVisible();
  await page.screenshot({ path: 'test-results/shots/module.png', fullPage: true });
  expect(await page.evaluate(() => (window as unknown as { asked: number }).asked)).toBe(0);
  await page.evaluate(() => (window as unknown as { a: { demonter(): void } }).a.demonter()); await expect(page.locator('#a > *')).toHaveCount(0);
});
test('module avec GPS et choix du véhicule', async ({ page }) => {
  await fakeGps(page); await page.goto('/hote.html');
  await page.evaluate(() => { (window as unknown as { SPEEDOMETER: typeof import('../src/v2/module') }).SPEEDOMETER.monter(document.querySelector('#a')!, { source: 'gps', choix: true }); });
  await go(page, 10); await expect(page.locator('#a #big')).toHaveText('36'); await expect(page.locator('#a #tag')).toHaveText('');
  await page.click('#a #others'); await page.click('#a [data-k=bike]'); await go(page, 5); await expect(page.locator('#a #big')).toHaveText('18,0');
});
