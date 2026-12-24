// @vitest-environment happy-dom
import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { monter, type Compteur, type MesureVol } from '../v3/module';
import { FLYING, flyingFrom, isFlying } from '../v3/flying';
import { GROUPS } from '../modules/vehicles/vehicles';
const KT = 1852 / 3600, FT = 0.3048;
let host: HTMLElement, c: Compteur;
const at = (k: string) => host.querySelector(`[data-e=${k}]`)!.textContent!.replace(/\s/g, ' ');
const jet = (o: Partial<MesureVol> = {}): MesureVol => ({ t: 0, indiquee: 250 * KT, sol: 450 * KT, mach: 0.78, altitude: 35000 * FT, verticale: (-1500 * FT) / 60, cap: 7.4, limite: 350 * KT, limiteMach: 0.82, ...o });
beforeEach(() => { vi.useFakeTimers(); document.body.innerHTML = '<div id="h"></div>'; host = document.getElementById('h')!; c = monter(host, { appareil: 'avion', nom: 'A320' }); });
afterEach(() => { c.demonter(); vi.useRealTimers(); });

test('mêmes appareils que l’onglet Volant de la V1, aucun autre', () => {
  expect([...FLYING].sort()).toEqual([...GROUPS.find((g) => g.id === 'volant')!.ids].sort());
  expect(isFlying('car')).toBe(false); expect(flyingFrom('helicoptere')).toBe('heli'); expect(() => flyingFrom('voiture')).toThrow('Appareil inconnu');
});
test('sans mesure : des tirets, jamais zéro', () => { for (const k of ['big', 'ias', 'gs', 'alt', 'dist']) expect(at(k)).toBe('–'); });
test('avion : nœuds, pieds, ft/min, Mach, cap', () => {
  c.mesurer(jet());
  expect([at('big'), at('unit'), at('ias'), at('gs'), at('alt'), at('vz'), at('mach'), at('hdg')]).toEqual(['250', 'nœuds', '250 nœuds', '450 nœuds', '35 000 ft', '-1 500 ft/min', '0,78', '007°']);
  expect(host.querySelector('.sv-over')).not.toBeNull(); expect(host.querySelector('.sv-alert')).toBeNull();
});
test('choix de la vitesse au cadran', () => {
  c.mesurer(jet());
  host.querySelector<HTMLElement>('[data-p=sol]')!.click(); expect(at('big')).toBe('450'); expect(host.querySelector('.sv-over')).toBeNull();
  host.querySelector<HTMLElement>('[data-p=mach]')!.click(); expect(at('big')).toBe('0,78'); expect(at('unit')).toBe('Mach');
});
test('survitesse : limite dépassée, ou décision du simulateur', () => {
  c.mesurer(jet({ indiquee: 351 * KT })); expect(host.querySelector('.sv-alert')).not.toBeNull();
  c.mesurer(jet({ mach: 0.83 })); expect(host.querySelector('.sv-alert')).not.toBeNull();
  c.mesurer(jet({ indiquee: 351 * KT, survitesse: false })); expect(host.querySelector('.sv-alert')).toBeNull();
});
test('distance : temps simulé, pause, saut d’étape, nouveau vol', () => {
  const sol = 1852 / 10; // 1 NM en 10 s
  c.mesurer(jet({ sol, t: 0 })); c.mesurer(jet({ sol, t: 10 })); expect(at('dist')).toBe('1,0 NM');
  c.mesurer(jet({ sol, t: 10, pause: true })); expect(at('dist')).toBe('1,0 NM');
  c.mesurer(jet({ sol, t: 3600 })); expect(at('dist')).toBe('1,0 NM');
  c.mesurer(jet({ sol, t: 3610 })); expect(at('dist')).toBe('2,0 NM'); expect(c.bilan()).toEqual({ duree: 20, distance: 3704, vitesseMax: sol });
  c.recommencer({ appareil: 'helicoptere', nom: 'H125' }); expect(at('dist')).toBe('–');
  c.mesurer(jet({ sol: 10 * KT, t: 3611 })); expect(at('dist')).toBe('0,0 NM'); expect(at('max')).toBe('10 nœuds');
});
test('simulateur muet : un tiret après 3 s, sauf en pause', () => {
  c.mesurer(jet({ pause: true })); vi.advanceTimersByTime(9000); expect(at('big')).toBe('250');
  c.mesurer(jet({ t: 1 })); vi.advanceTimersByTime(2000); expect(at('big')).toBe('250'); vi.advanceTimersByTime(2000); expect(at('big')).toBe('–'); expect(at('alt')).toBe('–');
  c.mesurer(jet({ t: 9 })); expect(at('big')).toBe('250');
});
test('drone et fusée : sans vitesse indiquée, le cadran passe à la vitesse sol', () => {
  c.recommencer({ appareil: 'drone' }); c.mesurer({ t: 0, sol: 15, altitude: 30, verticale: 1.26 }); expect([at('big'), at('unit'), at('alt'), at('vz'), at('mach')]).toEqual(['54', 'km/h', '30 m', '+1,3 m/s', '–']);
  expect(host.querySelector<HTMLButtonElement>('[data-p=indiquee]')!.disabled).toBe(true);
  c.recommencer({ appareil: 'fusee' }); c.mesurer({ t: 0, sol: 800 }); expect([at('big'), at('unit')]).toEqual(['800', 'm/s']);
});
test('valeur invalide : un tiret ; démontage complet', () => { c.mesurer(jet({ indiquee: NaN, sol: null, mach: null })); expect(at('big')).toBe('–'); c.demonter(); expect(host.children).toHaveLength(0); });
