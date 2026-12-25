import { expect, test as base, type Page } from '@playwright/test';
import { readFile } from 'node:fs/promises';

const PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==', 'base64');
// Aucune requête vers les vrais serveurs de cartes, et aucune erreur JavaScript tolérée.
const test = base.extend<{ errors: string[] }>({
  errors: [async ({ page, context }, use) => {
    const errors: string[] = [];
    page.on('pageerror', (e) => errors.push(e.message));
    await context.route('https://tile.openstreetmap.org/**', (r) => r.fulfill({ contentType: 'image/png', body: PNG, headers: { 'access-control-allow-origin': '*' } }));
    await use(errors);
    expect(errors).toEqual([]);
  }, { auto: true }],
});
type C = { latitude?: number; longitude?: number; accuracy?: number; speed?: number | null; altitude?: number | null; heading?: number | null };
declare global { interface Window { fix(t: number, c: C): void; fail(code: number): void } }

/** Remplace le GPS par une source pilotée par le test. */
const fakeGps = (page: Page) => page.addInitScript(() => {
  let ok: PositionCallback | null = null, ko: PositionErrorCallback | null | undefined = null;
  navigator.geolocation.watchPosition = (a, b) => { ok = a; ko = b; return 1; };
  navigator.geolocation.clearWatch = () => { ok = null; };
  window.fix = (timestamp, c) => ok?.({ timestamp, coords: { latitude: 48, longitude: 2, accuracy: 5, altitude: null, altitudeAccuracy: null, heading: null, speed: null, ...c } } as GeolocationPosition);
  window.fail = (code) => ko?.({ code } as GeolocationPositionError);
});
const drive = (page: Page) => page.evaluate(() => { for (let i = 0; i < 20; i++) window.fix(1e12 + i * 1000, { latitude: 48 + i * 0.00018, speed: 20, heading: 0, altitude: 100 }); });

test('trajet complet : vitesse, carte, arrivée, enregistrement, exports, relecture, suppression', async ({ page }) => {
  await fakeGps(page); await page.goto('/'); await page.click('#start'); await drive(page);
  await expect(page.locator('#big')).toHaveText('72'); await expect(page.locator('#r-max')).toHaveText('72 km/h');
  await expect(page.locator('#r-dist')).toHaveText('380 m'); await expect(page.locator('#r-dur')).toHaveText('00:19'); await expect(page.locator('#r-acc')).toContainText('excellent');
  await expect(page.locator('.pin')).toHaveCount(2); // départ + position
  await page.click('#dest'); await page.locator('#map').click({ position: { x: 90, y: 230 } });
  await expect(page.locator('#mapinfo')).toContainText(/^Arrivée à .* en ligne droite/);
  await page.click('#start');
  await expect(page.locator('.pin:not(.me)')).toHaveText(['Départ', 'Arrivée']); await expect(page.locator('#trips li')).toHaveCount(1);
  await expect(page.locator('#trip')).toHaveText('380 m'); await expect(page.locator('#r-total')).toHaveText('380 m'); await expect(page.locator('#distances li')).toContainText('1 trajet');
  await page.reload(); await expect(page.locator('#r-total')).toHaveText('380 m');
  for (const [f, re] of [['gpx', /<trkpt lat="48\.0000000"/], ['csv', /48,0000000;2,0000000;100,0;20,00/], ['json', /"distance": 380/]] as const) {
    const [d] = await Promise.all([page.waitForEvent('download'), page.getByLabel('Exporter ce trajet').selectOption(f)]);
    expect(await readFile(await d.path(), 'utf8')).toMatch(re);
  }
  await page.getByRole('button', { name: 'Voir', exact: true }).click(); await expect(page.locator('#mapinfo')).toContainText(/Trajet du .*380 m/);
  await page.getByRole('button', { name: 'Rejouer' }).click(); await expect(page.locator('#tag')).toHaveText('RELECTURE'); await expect(page.locator('#big')).toHaveText('72');
  await expect(page.locator('#status')).toHaveText('Relecture terminée', { timeout: 10000 }); await expect(page.locator('#trips li')).toHaveCount(1);
  await page.getByRole('button', { name: 'Supprimer' }).click(); await page.getByRole('button', { name: 'Confirmer ?' }).click(); await expect(page.locator('#trips .empty')).toBeVisible();
});
test('GPS du navigateur sans vitesse fournie : vitesse calculée', async ({ page, context }) => {
  await context.setGeolocation({ latitude: 43.3, longitude: 5.36, accuracy: 5 }); await page.goto('/'); await page.click('#start');
  await expect(page.locator('.pin')).toHaveCount(2);
  for (let i = 1; i < 6; i++) { await page.waitForTimeout(1000); await context.setGeolocation({ latitude: 43.3 + i * 0.0003, longitude: 5.36, accuracy: 5 }); }
  await expect(page.locator('#status')).toContainText('calculée d’après les positions');
  const v = parseFloat((await page.locator('#big').textContent())!); expect(v).toBeGreaterThan(80); expect(v).toBeLessThan(140);
});
test('vitesse en direct dès l’ouverture, bouton visible sans défiler', async ({ page }) => {
  await fakeGps(page); await page.goto('/'); await expect(page.locator('#big')).toHaveText('–');
  const b = (await page.locator('#start').boundingBox())!; expect(b.y + b.height).toBeLessThanOrEqual(844);
  await page.evaluate(() => { for (let i = 0; i < 5; i++) window.fix(1e12 + i * 1000, { speed: 10, latitude: 48 + i * 0.00009 }); });
  await expect(page.locator('#big')).toHaveText('36'); await expect(page.locator('#status')).toHaveText('GPS actif'); await expect(page.locator('#trips .empty')).toBeVisible();
  await expect(page.locator('#etat')).toContainText('Positions reçues5'); await expect(page.locator('#big')).toHaveText('–', { timeout: 9000 });
});
test('départ pendant la demande d’autorisation : la demande n’est pas annulée', async ({ page }) => {
  await fakeGps(page); await page.addInitScript(() => { const c = navigator.geolocation.clearWatch; (window as any).cleared = 0; navigator.geolocation.clearWatch = (i) => { (window as any).cleared++; c.call(navigator.geolocation, i); }; });
  await page.goto('/'); await page.click('#start'); expect(await page.evaluate(() => (window as any).cleared)).toBe(0);
  await drive(page); await expect(page.locator('#big')).toHaveText('72');
});
test('pas de satellite : nouvelle recherche par le réseau', async ({ page }) => {
  await page.addInitScript(() => { navigator.geolocation.watchPosition = (ok, ko, o) => { ((window as any).asked ??= []).push(o?.enableHighAccuracy); setTimeout(() => o?.enableHighAccuracy ? ko?.({ code: 3 } as GeolocationPositionError) : ok({ timestamp: 1e12, coords: { latitude: 48, longitude: 2, accuracy: 30, speed: null, altitude: null, altitudeAccuracy: null, heading: null } } as GeolocationPosition), 100); return 1; }; });
  await page.goto('/'); await expect(page.locator('.pin.me')).toBeVisible(); await expect(page.locator('#etat')).toContainText('réseau');
  await page.waitForTimeout(500); expect(await page.evaluate(() => (window as any).asked)).toEqual([true, false, true]);
});
test('position visible sans démarrer la mesure, même immobile', async ({ page, context }) => {
  await context.setGeolocation({ latitude: 48.8705, longitude: 2.3051, accuracy: 20 }); await page.goto('/');
  await expect(page.locator('.pin.me')).toBeVisible(); await expect(page.locator('.pin.me')).toHaveAttribute('data-label', 'Vous êtes ici');
  await expect(page.locator('#mapinfo')).toContainText('à 20 m près'); await expect(page.locator('#maphelp')).toHaveCount(0);
  const m = (await page.locator('#map').boundingBox())!, d = (await page.locator('.pin.me').boundingBox())!;
  expect(Math.abs(d.x + d.width / 2 - m.x - m.width / 2)).toBeLessThan(3); expect(Math.abs(d.y + d.height / 2 - m.y - m.height / 2)).toBeLessThan(3);
  await page.locator('#map').scrollIntoViewIfNeeded(); await page.waitForTimeout(500); await page.screenshot({ path: 'test-results/shots/position.png' });
  await page.click('#start'); await page.waitForTimeout(4500); await expect(page.locator('.pin.me')).toBeVisible();
});
test('carte : attente, refus, puis nouvel essai', async ({ page }) => {
  await fakeGps(page); await page.goto('/'); await expect(page.locator('#maphelp')).toContainText('Recherche de votre position');
  await page.evaluate(() => window.fail(1)); await expect(page.locator('#maphelp')).toContainText('Position refusée');
  await page.click('#maphelp button'); await page.evaluate(() => window.fix(1e12, {})); await expect(page.locator('.pin.me')).toBeVisible(); await expect(page.locator('#maphelp')).toHaveCount(0);
});
test('course à pied : vitesse et allure', async ({ page }) => {
  await fakeGps(page); await page.goto('/'); await page.click('#tab-sport'); await page.click('[data-k=run]'); await page.click('#start');
  await page.evaluate(() => { for (let i = 0; i < 10; i++) window.fix(1e12 + i * 1000, { speed: 3, latitude: 48 + i * 0.000027 }); });
  await expect(page.locator('#big')).toHaveText('10,8'); await expect(page.locator('#dial .second')).toHaveText('05:33 min/km');
  await page.screenshot({ path: 'test-results/shots/run.png' });
});
test('permission refusée : message clair, mesure arrêtée', async ({ page }) => {
  await fakeGps(page); await page.goto('/'); await page.click('#start'); await page.evaluate(() => window.fail(1));
  await expect(page.locator('#msg')).toContainText('refusé'); await expect(page.locator('#start')).toHaveText('Démarrer le trajet');
});
test('signal perdu : un tiret, jamais une ancienne vitesse', async ({ page }) => {
  await fakeGps(page); await page.goto('/'); await page.click('#start'); await drive(page); await expect(page.locator('#big')).toHaveText('72');
  await expect(page.locator('#big')).toHaveText('–', { timeout: 9000 }); await expect(page.locator('#status')).toContainText('Signal perdu');
});
test('alerte, unités et réglages conservés', async ({ page }) => {
  await fakeGps(page); await page.goto('/'); await page.fill('#limit', '50'); await page.click('#start');
  await page.evaluate(() => window.fix(1e12, { speed: 13 })); await expect(page.locator('#big')).toHaveText('47'); await expect(page.locator('.stage')).not.toHaveClass(/alert/);
  await page.evaluate(() => window.fix(1e12 + 1000, { speed: 20 })); await expect(page.locator('.stage')).toHaveClass(/alert/);
  await page.selectOption('#unit', 'mph'); await expect(page.locator('#big')).toHaveText(/^4[45]$/);
  await page.reload(); await expect(page.locator('#unit')).toHaveValue('mph'); await expect(page.locator('#limit')).toHaveValue('31.1');
});
test('récepteur série : NMEA, puis débranchement', async ({ page }) => {
  await page.addInitScript(() => {
    const e = new TextEncoder(), sum = (s: string) => '$' + s + '*' + [...s].reduce((c, x) => c ^ x.charCodeAt(0), 0).toString(16).padStart(2, '0') + '\r\n';
    const readable = new ReadableStream({ async start(c) {
      for (let i = 0; i < 8; i++) { c.enqueue(e.encode(sum(`GPGGA,12000${i},4318.000,N,00518.000,E,1,09,1.0,12.0,M,,,,`) + sum(`GPRMC,12000${i},A,4318.000,N,00518.000,E,15.0,090.0,010126,,`))); await new Promise((r) => setTimeout(r, 60)); }
      await new Promise((r) => setTimeout(r, 1500)); c.close();
    } });
    Object.defineProperty(navigator, 'serial', { value: { requestPort: async () => ({ open: async () => {}, close: async () => {}, readable }) } });
  });
  await page.goto('/'); await page.click('#tab-nautique'); await page.click('[data-k=boat]'); await page.selectOption('#source', 'serial'); await page.click('#start');
  await expect(page.locator('#big')).toHaveText('15,0'); await expect(page.locator('#status')).toContainText('9 satellites'); await expect(page.locator('#msg')).toContainText('débranché');
});
test('hors ligne : l’application se rouvre', async ({ page, context }) => {
  await page.goto('/'); await page.evaluate(() => navigator.serviceWorker.ready); await context.setOffline(true); await page.reload();
  await expect(page.locator('h1')).toHaveText('SPEEDOMETER'); await expect(page.locator('#map canvas')).toBeVisible();
});
test('aperçu intégré : simulation annoncée', async ({ page }) => {
  await page.route('**/frame', (r) => r.fulfill({ contentType: 'text/html', body: '<iframe src="/" style="width:100%;height:90vh"></iframe>' })); await page.goto('/frame');
  const f = page.frameLocator('iframe'); await expect(f.locator('#tag')).toHaveText('SIMULATION'); await expect(f.locator('#msg')).toContainText('simulées');
});
for (const [w, h, scheme] of [[360, 740, 'light'], [390, 844, 'dark'], [720, 900, 'light'], [1366, 768, 'light']] as const) {
  test(`mise en page ${w} px : aucun débordement, aiguille en place`, async ({ page }) => {
    await page.setViewportSize({ width: w, height: h }); await page.emulateMedia({ colorScheme: scheme }); await page.goto('/');
    await page.selectOption('#source', 'demo');
    let first = true;
    for (const tab of ['roulant', 'volant', 'nautique', 'sport']) {
      await page.click('#tab-' + tab);
      for (const k of await page.locator('[data-k]').evaluateAll((a) => a.map((e) => (e as HTMLElement).dataset.k!))) {
        await page.click(`[data-k=${k}]`); if (first) await page.click('#start'); first = false;
        await expect(page.locator('#tag')).toHaveText('SIMULATION');
        await page.waitForTimeout(k === 'heli' ? 4000 : k === 'rocket' ? 8000 : 150);
        expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
        expect(await page.locator('.vehicles button, .tabs button').evaluateAll((a) => a.every((e) => e.scrollWidth <= e.clientWidth + 1))).toBe(true);
        const d = (await page.locator('#dial .face').boundingBox())!, n = (await page.locator('.needle').boundingBox())!;
        expect(n.x >= d.x - 1 && n.y >= d.y - 1 && n.x + n.width <= d.x + d.width + 1 && n.y + n.height <= d.y + d.height + 1).toBe(true);
        if (k === 'heli' || k === 'rocket' || k === 'swim') await page.screenshot({ path: `test-results/shots/${k}-${w}.png` });
      }
    }
    await page.click('#hud'); await expect(page.locator('.hudin b')).toBeVisible(); if (w === 390) await page.screenshot({ path: 'test-results/shots/hud.png' });
    await page.keyboard.press('Escape'); await expect(page.locator('#hudview')).toHaveCount(0);
  });
}
