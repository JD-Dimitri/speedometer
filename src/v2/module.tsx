import { flushSync } from 'react-dom';
import { createRoot } from 'react-dom/client';
import type { TripData } from '../types';
import { average, duration } from '../modules/analytics/trip';
import css from './module.css?inline';
import { Meter, type Mesure, type MeterSource } from './meter';
import { Panel } from './Panel';
import { rollingFrom } from './rolling';

export interface Options {
  /** « simulateur » par défaut : la page hôte envoie la vitesse avec mesurer(). */ source?: MeterSource;
  /** voiture (par défaut), moto, velo, camion, bus, train */ vehicule?: string;
  /** Affiche le choix « Voiture / Autre véhicule roulant ». */ choix?: boolean;
}
const resume = (t: TripData | null) => t && { duree: duration(t), distance: t.distance, vitesseMax: t.max, vitesseMoyenne: average(t), accelerationMax: t.maxAccel, freinageMax: t.maxBrake };

/** Place un compteur dans un élément de la page. Unités de l'interface : m, s, m/s ; limite en km/h. */
export function monter(element: HTMLElement, { source = 'simulateur', vehicule, choix = false }: Options = {}) {
  const meter = new Meter(rollingFrom(vehicule), source);
  const host = document.createElement('div'), shadow = host.attachShadow({ mode: 'open' }), style = document.createElement('style'), box = document.createElement('div');
  host.className = 'speedometer-v2'; style.textContent = css; shadow.append(style, box); element.append(host);
  const root = createRoot(box);
  flushSync(() => root.render(<Panel meter={meter} choice={choix} />));
  return {
    mesurer: (m: Mesure) => meter.mesurer(m),
    /** Limite en km/h pour les sources gps et demo ; null pour aucune. */ limiter: (kmh: number | null) => meter.setLimit(kmh),
    recommencer: () => meter.restart(),
    /** Bilan du trajet en cours, ou null avant la première mesure. */ bilan: () => resume(meter.state.trip),
    demonter: () => { meter.destroy(); root.unmount(); host.remove(); },
  };
}
export const version = '2.0.0';
