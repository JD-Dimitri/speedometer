import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { Meter } from '../v2/meter';
import { isRolling, OTHERS, rollingFrom } from '../v2/rolling';

let m: Meter;
beforeEach(() => { vi.useFakeTimers({ toFake: ['setInterval', 'clearInterval', 'performance', 'Date'] }); m = new Meter('car', 'simulateur'); });
afterEach(() => { m.destroy(); vi.useRealTimers(); });

test('V2 : véhicules roulants seulement, voiture par défaut', () => {
  expect(rollingFrom(undefined)).toBe('car'); expect(rollingFrom('velo')).toBe('bike');
  for (const k of ['boat', 'plane', 'drone', 'heli', 'rocket', 'walk', 'run', null]) expect(isRolling(k)).toBe(false);
  expect(OTHERS).not.toContain('car'); expect(() => rollingFrom('bateau')).toThrow('Véhicule inconnu');
});
test('module : vitesse du simulateur affichée sans filtre ni retard', () => {
  for (let i = 0; i <= 50; i++) m.mesurer({ t: i / 5, vitesse: Math.min(20, i * 0.6), limite: 50 });
  const { sample, trip, limit } = m.state;
  expect(sample!.speed).toBe(20); expect(limit).toBe(50); expect(trip!.max).toBe(20);
  // 0 à 20 m/s à 3 m/s² (66,7 m), puis 3,33 s à 20 m/s
  expect(trip!.distance).toBeGreaterThan(132); expect(trip!.distance).toBeLessThan(134);
  expect(Math.abs(sample!.accel!)).toBeLessThan(0.1);
});
test('module : marche arrière positive, mesures invalides ou répétées ignorées', () => {
  m.mesurer({ t: 1, vitesse: -2 }); expect(m.state.sample!.speed).toBe(2);
  m.mesurer({ t: 1, vitesse: 9 }); m.mesurer({ t: NaN, vitesse: 9 }); m.mesurer({ t: 2, vitesse: NaN }); expect(m.state.sample!.speed).toBe(2);
});
test('module : limite conservée si absente, retirée si null', () => {
  m.mesurer({ t: 1, vitesse: 1, limite: 30 }); m.mesurer({ t: 2, vitesse: 1 }); expect(m.state.limit).toBe(30);
  m.mesurer({ t: 3, vitesse: 1, limite: null }); expect(m.state.limit).toBeNull();
});
test('module : source muette = tiret ; pause = valeur gardée', () => {
  m.mesurer({ t: 1, vitesse: 10 }); m.mesurer({ t: 1, vitesse: 10, pause: true }); vi.advanceTimersByTime(20000); expect(m.state.sample!.speed).toBe(10);
  m.mesurer({ t: 1.2, vitesse: 10 }); vi.advanceTimersByTime(4000); expect(m.state.sample!.speed).toBeNull(); expect(m.state.status).toBe('Signal perdu');
  m.mesurer({ t: 1.4, vitesse: 10 }); expect(m.state.sample!.speed).toBe(10); expect(m.state.sample!.accel).toBeNull();
});
test('module : nouveau trajet remis à zéro', () => {
  m.mesurer({ t: 1, vitesse: 10 }); m.mesurer({ t: 2, vitesse: 10 }); m.restart('moto');
  expect(m.state.trip).toBeNull(); expect(m.state.vehicle).toBe('moto'); m.mesurer({ t: 0, vitesse: 5 }); expect(m.state.trip!.max).toBe(5);
});
