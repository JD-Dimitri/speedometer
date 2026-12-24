import type { Vehicle, VehicleId } from '../../types';

export const VEHICLES: Record<VehicleId, Vehicle> = {
  car: { name: 'Voiture', medium: 'road', unit: 'kmh', max: 55, amax: 12, dead: 0.5, vert: false },
  moto: { name: 'Moto', medium: 'road', unit: 'kmh', max: 66, amax: 14, dead: 0.5, vert: false },
  bike: { name: 'Vélo', medium: 'road', unit: 'kmh', max: 16, amax: 6, dead: 0.4, vert: false, fine: true },
  walk: { name: 'Marche', medium: 'road', unit: 'kmh', max: 2.7, amax: 3, dead: 0.3, vert: false, fine: true, onFoot: true },
  run: { name: 'Course', medium: 'road', unit: 'kmh', max: 5.5, amax: 5, dead: 0.3, vert: false, fine: true, onFoot: true },
  truck: { name: 'Camion', medium: 'road', unit: 'kmh', max: 33, amax: 8, dead: 0.5, vert: false },
  bus: { name: 'Bus', medium: 'road', unit: 'kmh', max: 33, amax: 8, dead: 0.5, vert: false },
  train: { name: 'Train', medium: 'road', unit: 'kmh', max: 100, amax: 3, dead: 0.5, vert: false },
  boat: { name: 'Bateau', medium: 'water', unit: 'kn', max: 20, amax: 6, dead: 0.25, vert: false, fine: true },
  drone: { name: 'Drone', medium: 'air', unit: 'kmh', max: 33, amax: 25, dead: 0.5, vert: true },
  heli: { name: 'Hélicoptère', medium: 'air', unit: 'kn', max: 80, amax: 15, dead: 0.5, vert: true },
  plane: { name: 'Avion', medium: 'air', unit: 'kn', max: 300, amax: 30, dead: 0.5, vert: true },
  rocket: { name: 'Fusée', medium: 'space', unit: 'ms', max: 800, amax: 200, dead: 0.5, vert: true },
};
export const VEHICLE_IDS = Object.keys(VEHICLES) as VehicleId[];
