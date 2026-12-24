export type UnitId = 'kmh' | 'mph' | 'kn' | 'ms' | 'mach';
export type VehicleId = 'car' | 'moto' | 'truck' | 'bus' | 'bike' | 'walk' | 'run' | 'swim' | 'horse' | 'skate' | 'ski' | 'kayak' | 'jetski' | 'ship' | 'sail' | 'train' | 'boat' | 'drone' | 'heli' | 'plane' | 'rocket';
export type Medium = 'road' | 'water' | 'air' | 'space';
export type SourceId = 'gps' | 'serial' | 'demo';
export interface LatLon { lat: number; lon: number }

export interface Vehicle {
  name: string; medium: Medium; unit: UnitId;
  /** Fond d'échelle initial (m/s). */ max: number;
  /** Accélération plausible (m/s²) : sert au filtrage et au rejet des sauts. */ amax: number;
  /** Sous ce seuil (m/s), l'appareil est considéré immobile. */ dead: number;
  /** La vitesse affichée inclut la composante verticale. */ vert: boolean;
  /** Affiche une décimale. */ fine?: boolean;
  /** Mode lent : le déplacement est recherché sur une durée plus longue. */ slow?: boolean;
  /** Affiche l'allure pour cette distance (m). */ pace?: number;
  /** Limite à connaître avant de mesurer. */ note?: string;
}

/** Mesure brute reçue d'une source. Unités SI, t en millisecondes. */
export interface Fix {
  t: number; lat?: number | null; lon?: number | null; acc?: number | null;
  /** Vitesse horizontale. */ speed?: number | null;
  /** Vitesse 3D déjà calculée par la source (télémétrie). */ total?: number | null;
  alt?: number | null; altAcc?: number | null; heading?: number | null; vz?: number | null; sats?: number | null;
}

/** Mesure filtrée, prête à afficher. */
export interface Sample {
  t: number; speed: number | null; ground: number | null; vz: number | null; accel: number | null; alt: number | null;
  heading: number | null; acc: number | null; lat: number | null; lon: number | null; sats: number | null;
  derived: boolean; rejected: boolean;
}

/** [t, lat, lon, altitude, vitesse] */
export type TripPoint = [number, number | null, number | null, number | null, number | null];
export interface TripData {
  id: string; vehicle: VehicleId; source: SourceId; start: number; end: number;
  max: number; maxAlt: number | null; maxAccel: number; maxBrake: number; distance: number; moving: number; points: TripPoint[];
}
