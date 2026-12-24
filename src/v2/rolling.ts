import type { UnitId, VehicleId } from '../types';

/** V2 : la voiture d'abord, les autres véhicules roulants en option. Les réglages de mesure restent ceux de VEHICLES. */
export const CAR = 'car' satisfies VehicleId;
export const OTHERS = ['moto', 'bike', 'truck', 'bus', 'train'] as const satisfies readonly VehicleId[];
export type RollingId = typeof CAR | (typeof OTHERS)[number];
export const isRolling = (id: unknown): id is RollingId => id === CAR || (OTHERS as readonly unknown[]).includes(id);

export const ROLLING_UNITS: UnitId[] = ['kmh', 'mph', 'ms'];
/** Raccourcis de l'alerte, en km/h. Ce sont des repères à choisir, pas la limite légale du lieu. */
export const QUICK_LIMITS = [30, 50, 80, 90, 110, 130];

/** Noms français acceptés par le module, pour les projets qui l'intègrent. */
const NAMES: Record<string, RollingId> = { voiture: 'car', moto: 'moto', velo: 'bike', camion: 'truck', bus: 'bus', train: 'train' };
export function rollingFrom(name: string | undefined): RollingId {
  if (name == null) return CAR;
  const id = NAMES[name] ?? name;
  if (!isRolling(id)) throw Error(`Véhicule inconnu : ${name}. Valeurs possibles : ${Object.keys(NAMES).join(', ')}.`);
  return id;
}
