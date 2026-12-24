import type { Vehicle, VehicleId } from '../../types';

export const VEHICLES: Record<VehicleId, Vehicle> = {
  car: { name: 'Voiture', medium: 'road', unit: 'kmh', max: 55, amax: 12, dead: 0.5, vert: false },
  moto: { name: 'Moto', medium: 'road', unit: 'kmh', max: 66, amax: 14, dead: 0.5, vert: false },
  bike: { name: 'Vélo', medium: 'road', unit: 'kmh', max: 16, amax: 6, dead: 0.4, vert: false, fine: true },
  walk: { name: 'Marche', medium: 'road', unit: 'kmh', max: 2.7, amax: 3, dead: 0.3, vert: false, fine: true, slow: true, pace: 1000 },
  run: { name: 'Course', medium: 'road', unit: 'kmh', max: 5.5, amax: 5, dead: 0.3, vert: false, fine: true, slow: true, pace: 1000 },
  swim: { name: 'Natation', medium: 'water', unit: 'kmh', max: 1.38, amax: 2, dead: 0.2, vert: false, fine: true, slow: true, pace: 100,
    note: 'Le GPS ne passe pas sous l’eau. Gardez le téléphone à l’air libre, dans une pochette étanche sur une bouée. En piscine couverte, la mesure ne marche pas.' },
  horse: { name: 'Équitation', medium: 'road', unit: 'kmh', max: 16, amax: 8, dead: 0.3, vert: false, fine: true },
  skate: { name: 'Roller', medium: 'road', unit: 'kmh', max: 11, amax: 5, dead: 0.3, vert: false, fine: true },
  ski: { name: 'Ski', medium: 'road', unit: 'kmh', max: 22, amax: 10, dead: 0.4, vert: false, fine: true },
  kayak: { name: 'Kayak', medium: 'water', unit: 'kmh', max: 5.5, amax: 4, dead: 0.25, vert: false, fine: true, slow: true },
  jetski: { name: 'Jet-ski', medium: 'water', unit: 'kmh', max: 27, amax: 10, dead: 0.3, vert: false },
  ship: { name: 'Navire', medium: 'water', unit: 'kn', max: 15, amax: 2, dead: 0.25, vert: false, fine: true },
  sail: { name: 'Voilier', medium: 'water', unit: 'kn', max: 10, amax: 4, dead: 0.25, vert: false, fine: true },
  truck: { name: 'Camion', medium: 'road', unit: 'kmh', max: 33, amax: 8, dead: 0.5, vert: false },
  bus: { name: 'Bus', medium: 'road', unit: 'kmh', max: 33, amax: 8, dead: 0.5, vert: false },
  train: { name: 'Train', medium: 'road', unit: 'kmh', max: 100, amax: 3, dead: 0.5, vert: false },
  boat: { name: 'Bateau', medium: 'water', unit: 'kn', max: 20, amax: 6, dead: 0.25, vert: false, fine: true },
  drone: { name: 'Drone', medium: 'air', unit: 'kmh', max: 33, amax: 25, dead: 0.5, vert: true },
  heli: { name: 'Hélicoptère', medium: 'air', unit: 'kn', max: 80, amax: 15, dead: 0.5, vert: true },
  plane: { name: 'Avion', medium: 'air', unit: 'kn', max: 300, amax: 30, dead: 0.5, vert: true },
  rocket: { name: 'Fusée', medium: 'space', unit: 'ms', max: 800, amax: 200, dead: 0.5, vert: true },
};
/** Onglets. Un mode peut figurer dans deux onglets. */
export const GROUPS: { id: string; name: string; ids: VehicleId[] }[] = [
  { id: 'roulant', name: 'Roulant', ids: ['car', 'moto', 'bike', 'truck', 'bus', 'train'] },
  { id: 'volant', name: 'Volant', ids: ['drone', 'heli', 'plane', 'rocket'] },
  { id: 'nautique', name: 'Nautique', ids: ['boat', 'ship', 'sail', 'jetski', 'kayak'] },
  { id: 'sport', name: 'Sport', ids: ['walk', 'run', 'swim', 'bike', 'horse', 'skate', 'ski'] },
];
export const VEHICLE_IDS = Object.keys(VEHICLES) as VehicleId[];
