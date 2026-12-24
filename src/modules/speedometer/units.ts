import type { UnitId } from '../../types';

export const UNITS: Record<UnitId, { label: string; k: number }> = {
  kmh: { label: 'km/h', k: 3.6 },
  mph: { label: 'mph', k: 1 / 0.44704 },
  kn: { label: 'nœuds', k: 3600 / 1852 },
  ms: { label: 'm/s', k: 1 },
  mach: { label: 'Mach', k: NaN }, // dépend de l'altitude, voir convert()
};
export const UNIT_IDS = Object.keys(UNITS) as UnitId[];

// Atmosphère standard : altitude géopotentielle de base (m), température (K), gradient (K/m)
const ISA: [number, number, number][] = [[0, 288.15, -0.0065], [11000, 216.65, 0], [20000, 216.65, 0.001], [32000, 228.65, 0.0028],
  [47000, 270.65, 0], [51000, 270.65, -0.0028], [71000, 214.65, -0.002]];
const ISA_TOP = 84852;

/** Vitesse du son (m/s) en atmosphère standard ; null au-dessus d'environ 86 km. */
export function soundSpeed(alt: number | null): number | null {
  const z = Math.max(-1000, alt ?? 0);
  const h = (z * 6356766) / (6356766 + z);
  if (h > ISA_TOP) return null;
  let b = ISA[0]!;
  for (const layer of ISA) if (h >= layer[0]) b = layer;
  return Math.sqrt(1.4 * 287.05287 * (b[1] + b[2] * (h - b[0])));
}
export function convert(ms: number | null | undefined, unit: UnitId, alt: number | null = 0): number | null {
  if (ms == null || !Number.isFinite(ms)) return null;
  if (unit === 'mach') { const a = soundSpeed(alt); return a ? ms / a : null; }
  return ms * UNITS[unit].k;
}
export function toMs(value: number, unit: UnitId, alt: number | null = 0): number | null {
  if (unit === 'mach') { const a = soundSpeed(alt); return a ? value * a : null; }
  return value / UNITS[unit].k;
}
