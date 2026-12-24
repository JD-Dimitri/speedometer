import type { VehicleId } from '../types';

/** V3 : véhicules volants seulement. Les réglages de mesure restent ceux de VEHICLES. */
export const FLYING = ['plane', 'heli', 'drone', 'rocket'] as const satisfies readonly VehicleId[];
export type FlyingId = (typeof FLYING)[number];
export const isFlying = (id: unknown): id is FlyingId => (FLYING as readonly unknown[]).includes(id);

/** Noms français acceptés par le module, comme dans la V2. */
const NAMES: Record<string, FlyingId> = { avion: 'plane', helicoptere: 'heli', drone: 'drone', fusee: 'rocket' };
export function flyingFrom(name: string | undefined): FlyingId {
  if (name == null) return 'plane';
  const id = NAMES[name] ?? name;
  if (!isFlying(id)) throw Error(`Appareil inconnu : ${name}. Valeurs possibles : ${Object.keys(NAMES).join(', ')}.`);
  return id;
}
