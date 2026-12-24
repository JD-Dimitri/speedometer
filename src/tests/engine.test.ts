import { expect, test } from 'vitest';
import type { Sample, Vehicle } from '../types';
import { convert, soundSpeed, toMs } from '../modules/speedometer/units';
import { scaleFor } from '../modules/speedometer/scale';
import { Estimator } from '../modules/speedometer/estimator';
import { bearing, haversine, move, signalQuality } from '../modules/geolocation/geo';
import { average, duration, totals, Trip } from '../modules/analytics/trip';
import { toCsv, toGpx, toJson } from '../modules/history/export';
import { LineParser } from '../modules/telemetry/lineParser';
import { Demo } from '../modules/simulation/demo';
import { pace } from '../utils/format';
import { GROUPS, VEHICLE_IDS, VEHICLES } from '../modules/vehicles/vehicles';

let seed = 7;
const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const gauss = () => Math.sqrt(-2 * Math.log(rnd())) * Math.cos(6.283185 * rnd());
const near = (a: number | null | undefined, b: number, tol: number) => { expect(a).not.toBeNull(); expect(Math.abs(a! - b)).toBeLessThanOrEqual(tol); };
const sum = (s: string) => '$' + s + '*' + [...s].reduce((c, x) => c ^ x.charCodeAt(0), 0).toString(16).toUpperCase().padStart(2, '0');
const sample = (o: Partial<Sample>): Sample => ({ t: 0, speed: null, ground: null, vz: null, accel: null, alt: null, heading: null, acc: 5, lat: null, lon: null, sats: null, derived: false, rejected: false, ...o });
function run(v: Vehicle, n: number, f: (i: number) => Parameters<Estimator['push']>[0]) { const e = new Estimator(v), out: Sample[] = []; for (let i = 0; i < n; i++) out.push(e.push(f(i))!); return out; }
const { car, rocket, plane } = VEHICLES;

test('conversions d’unités', () => {
  near(convert(10, 'kmh'), 36, 1e-9); near(convert(44.704, 'mph'), 100, 1e-9); near(convert(1852 / 3600, 'kn'), 1, 1e-9); near(toMs(50, 'kmh'), 13.8889, 1e-3);
  expect(convert(null, 'kmh')).toBeNull();
});
test('vitesse du son en atmosphère standard', () => {
  near(soundSpeed(0), 340.29, 0.05); near(soundSpeed(11000), 295.1, 0.2); near(soundSpeed(20000), 295.07, 0.1);
  expect(convert(3000, 'mach', 120000)).toBeNull();
});
test('distance, cap, antiméridien', () => {
  near(haversine({ lat: 0, lon: 0 }, { lat: 0, lon: 1 }), 111195, 5);
  const o = { lat: 48, lon: 2 }, p = move(o, 33, 5000);
  near(haversine(o, p), 5000, 0.01); near(bearing(o, p), 33, 0.01); near(move({ lat: 0, lon: 179.99 }, 90, 5000).lon, -179.965, 0.001);
  expect(signalQuality(4)).toBe('excellent'); expect(signalQuality(80)).toBe('faible');
});
test('vitesse GPS suivie sans retard, accélération mesurée', () => {
  const o = run(car, 20, (i) => ({ t: i * 1000, speed: i * 2 })).at(-1)!;
  near(o.speed, 38, 1); near(o.accel, 2, 0.2); expect(o.derived).toBe(false);
});
test('freinage : accélération négative', () => near(run(car, 10, (i) => ({ t: i * 1000, speed: 40 - 4 * i })).at(-1)!.accel, -4, 0.4));
test('à l’arrêt : affiche 0', () => expect(run(car, 5, (i) => ({ t: i * 1000, speed: 0.2 * rnd() })).at(-1)!.speed).toBe(0));
test('vitesse déduite des positions bruitées', () => {
  let p = { lat: 48, lon: 2 };
  const s = run(car, 90, (i) => { p = move(p, 60, 25); return { t: i * 1000, ...move(move(p, 0, 1.5 * gauss()), 90, 1.5 * gauss()), acc: 4, speed: null }; }).slice(11);
  expect(s.every((x) => x.derived)).toBe(true);
  expect(s.reduce((a, x) => a + Math.abs(x.speed! - 25), 0) / s.length).toBeLessThan(2);
});
test('immobile sans vitesse GPS : pas de vitesse fantôme', () => {
  const s = run(car, 60, (i) => ({ t: i * 1000, ...move(move({ lat: 48, lon: 2 }, 0, 2 * gauss()), 90, 2 * gauss()), acc: 8, speed: null })).slice(6);
  expect(Math.max(...s.map((x) => x.speed!))).toBeLessThan(1);
});
test('marche sans vitesse GPS : lente mais bien mesurée', () => {
  let p = { lat: 48, lon: 2 };
  const s = run(VEHICLES.walk, 90, (i) => { p = move(p, 60, 1.3); return { t: i * 1000, ...move(move(p, 0, gauss()), 90, gauss()), acc: 10, speed: null }; }).slice(30);
  near(s.reduce((a, x) => a + x.speed!, 0) / s.length, 1.3, 0.2); expect(Math.min(...s.map((x) => x.speed!))).toBeGreaterThan(0.7);
});
test('allure', () => { expect(pace(1000 / 330)).toBe('05:30 min/km'); expect(pace(0)).toBe(''); expect(pace(1, 100)).toBe('01:40 min/100 m'); });
test('saut isolé rejeté, changement durable accepté', () => {
  const s = run(car, 16, (i) => ({ t: i * 1000, speed: i < 10 ? 20 : i === 10 ? 300 : 90 }));
  expect(s[10]!.rejected).toBe(true); near(s[10]!.speed, 20, 0.5); near(s[15]!.speed, 90, 1);
});
test('horodatage répété ou en arrière ignoré', () => {
  const e = new Estimator(car); e.push({ t: 1000, speed: 5 });
  expect(e.push({ t: 1000, speed: 5 })).toBeNull(); expect(e.push({ t: 500, speed: 5 })).toBeNull();
});
test('fusée : vitesse verticale déduite de l’altitude', () => {
  const o = run(rocket, 41, (i) => ({ t: i * 250, speed: 0, alt: 15 * (i / 4) ** 2, altAcc: 6 })).at(-1)!;
  near(o.speed, 300, 20); near(o.vz, 300, 20);
});
test('avion en palier, voiture : le bruit d’altitude ne change rien', () => {
  for (const v of [plane, car]) near(run(v, 60, (i) => ({ t: i * 1000, speed: 100, alt: 3000 + 3 * gauss(), altAcc: 8 })).at(-1)!.speed, 100, 0.6);
});
test('trajet : distance, moyenne, tunnel', () => {
  const t = new Trip('car', 'gps'); let p = { lat: 48, lon: 2 };
  for (let i = 0; i <= 100; i++) { t.add(sample({ t: 1000 + i * 1000, speed: 20, ground: 20, ...p })); p = move(p, 0, 20); }
  near(t.distance, 2000, 0.1); near(average(t), 20, 0.01); expect(duration(t)).toBe(100);
  t.add(sample({ t: 161000, speed: 20, ground: 20, ...move(p, 0, 1180) })); near(t.distance, 3200, 1);
});
test('totaux par mode : réels seulement, sans compter deux fois le trajet en cours', () => {
  const t = (id: string, vehicle: 'car' | 'walk', source: 'gps' | 'demo', distance: number) => ({ ...new Trip(vehicle, source).toData(), id, distance });
  const r = totals([t('a', 'car', 'gps', 1000), t('b', 'car', 'gps', 500), t('c', 'car', 'demo', 9000), t('d', 'walk', 'gps', 40)], t('b', 'car', 'gps', 700));
  expect(r.get('car')).toEqual({ distance: 1700, count: 2 }); expect(r.get('walk')).toEqual({ distance: 40, count: 1 });
});
test('chaque mode est rangé dans un onglet', () => expect(new Set(GROUPS.flatMap((g) => g.ids))).toEqual(new Set(VEHICLE_IDS)));
test('exports GPX, CSV et JSON', () => {
  const t = new Trip('boat', 'demo'); t.add(sample({ t: 1, speed: 5, lat: 43.5, lon: 5.25, alt: 2 })); t.add(sample({ t: 1000 }));
  const g = toGpx(t); expect(g).toContain('lat="43.5000000" lon="5.2500000"'); expect(g).toContain('SIMULATION'); expect(g.match(/<trkpt/g)).toHaveLength(1);
  expect(toCsv(t)).toContain('43,5000000;5,2500000;2,0;5,00;18,0;SIMULATION');
  const j = JSON.parse(toJson(t)); expect(j.source).toBe('SIMULATION'); expect(j.points).toHaveLength(2); expect(j.points[0].speed).toBe(5);
});
test('NMEA : trames découpées, somme de contrôle, absence de position', () => {
  const p = new LineParser(), s = sum('GNGGA,123519.00,4807.038,N,01131.000,E,1,08,0.9,545.4,M,46.9,M,,') + '\r\n' + sum('GNRMC,123519.50,A,4807.038,N,01131.000,W,022.4,084.4,230326,,') + '\r\n';
  const out = [...p.feed(s.slice(0, 50), 1e6), ...p.feed(s.slice(50), 1e6)]; expect(out).toHaveLength(1);
  const f = out[0]!; near(f.lat, 48.1173, 1e-4); near(f.lon, -11.516667, 1e-4); near(f.speed, 11.5236, 1e-3); expect(f).toMatchObject({ alt: 545.4, sats: 8, t: Date.UTC(2026, 2, 23, 12, 35, 19, 500) });
  expect(p.line('$GNRMC,123519,A,4807.038,N,01131.000,E,022.4,084.4,230326,,*00')).toBeNull(); expect(p.bad).toBe(1);
  expect(p.line(sum('GNRMC,123519,V,,,,,,,230326,,'))).toBeNull(); expect(p.noFix).toBe(true);
});
test('télémétrie JSON', () => {
  const p = new LineParser(), o = new Estimator(rocket).push(p.feed('{"v":812.5,"alt":20500,"vz":800}\n', 5)[0]!)!;
  near(o.speed, 812.5, 1e-9); expect(o.vz).toBe(800); expect(p.line('{"v":"x"}')).toBeNull(); expect(p.line('{oops')).toBeNull();
});
test('échelles du cadran régulières', () => {
  for (const v of [0.4, 1, 16, 58, 198, 800, 1500, 25000]) { const s = scaleFor(v); expect(s.top).toBeGreaterThanOrEqual(v); expect(s.n).toBeGreaterThanOrEqual(5); expect(s.n).toBeLessThanOrEqual(12); near(s.n * s.step, s.top, 1e-6); }
});
test.each(VEHICLE_IDS)('démonstration %s : valeurs plausibles', (k) => {
  const d = new Demo(k), s = run(VEHICLES[k], 1500, (i) => d.step(0.2, i * 200)); 
  expect(s.every((x) => Number.isFinite(x.speed) && Number.isFinite(x.lat))).toBe(true);
  const max = Math.max(...s.map((x) => x.speed!)); expect(max).toBeGreaterThan(VEHICLES[k].slow ? 0.9 : 3); expect(max).toBeLessThan(900);
});
