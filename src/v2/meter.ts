import type { Fix, Sample, TripData } from '../types';
import { Estimator } from '../modules/speedometer/estimator';
import { Trip } from '../modules/analytics/trip';
import { Demo } from '../modules/simulation/demo';
import { VEHICLES } from '../modules/vehicles/vehicles';
import { watchDevice } from '../modules/geolocation/deviceGps';
import type { RollingId } from './rolling';

export type MeterSource = 'simulateur' | 'gps' | 'demo';
/** Mesure envoyée par un simulateur. */
export interface Mesure {
  /** Secondes de simulation, toujours croissantes ; figées pendant une pause. */ t: number;
  /** m/s ; négative en marche arrière. */ vitesse: number;
  /** Limite en vigueur, km/h ; null si aucune. */ limite?: number | null;
  /** Degrés, 0 = nord. */ cap?: number | null;
  /** Vrai quand la simulation est en pause : la valeur reste affichée. */ pause?: boolean;
}
export interface MeterState {
  vehicle: RollingId; source: MeterSource; sample: Sample | null; trip: TripData | null;
  /** km/h */ limit: number | null; status: string; error: string;
}
const LOST = 3000, GPS_LOST = 6000;

/** Mesure du module intégré : aucune page, aucun stockage, aucune position demandée sans source « gps ». */
export class Meter {
  state: MeterState;
  private subs = new Set<() => void>();
  private trip: Trip;
  private est: Estimator;
  private stopSource = () => {};
  private readonly clock: ReturnType<typeof setInterval>;
  private seen = 0;
  private paused = false;
  private last: { t: number; v: number; a: number | null } | null = null;

  constructor(vehicle: RollingId, source: MeterSource) {
    this.trip = new Trip(vehicle, 'demo'); this.est = new Estimator(VEHICLES[vehicle]);
    this.state = { vehicle, source, sample: null, trip: null, limit: null, status: '', error: '' };
    this.clock = setInterval(() => this.tick(), 500);
    this.restart(vehicle);
  }
  subscribe = (f: () => void) => { this.subs.add(f); return () => { this.subs.delete(f); }; };
  snapshot = () => this.state;
  private set(p: Partial<MeterState>) { this.state = { ...this.state, ...p }; this.subs.forEach((f) => f()); }

  /** Nouveau trajet, compteurs à zéro. */
  restart(vehicle = this.state.vehicle) {
    this.stopSource(); this.stopSource = () => {};
    const { source } = this.state;
    this.trip = new Trip(vehicle, source === 'gps' ? 'gps' : 'demo'); this.est = new Estimator(VEHICLES[vehicle]); this.last = null; this.paused = false;
    this.set({ vehicle, sample: null, trip: null, error: '', status: source === 'gps' ? 'Recherche du signal GPS…' : 'En attente de la première mesure' });
    if (source === 'gps') try {
      this.stopSource = watchDevice((f) => this.fix(f), (code) => {
        if (code === 1) { this.stopSource(); this.set({ sample: null, status: 'GPS refusé', error: 'L’accès à la position est refusé. Autorisez la localisation pour cette page, puis recommencez.' }); }
        else if (!this.state.sample) this.set({ error: 'Pas encore de position. Activez la localisation et placez-vous à ciel ouvert.' });
      });
    } catch (e) { this.set({ status: 'GPS indisponible', error: (e as Error).message }); }
    if (source === 'demo') {
      const demo = new Demo(vehicle), id = setInterval(() => this.fix(demo.step(0.2, Date.now())), 200);
      this.stopSource = () => clearInterval(id);
    }
  }
  private fix(f: Fix) {
    const s = this.est.push(f);
    if (s) this.show(s, this.state.source === 'demo' ? 'Démonstration : valeurs simulées' : s.speed == null ? 'Position reçue, calcul de la vitesse…' : 'GPS actif');
  }
  private show(s: Sample, status: string) {
    this.seen = performance.now(); this.trip.add(s);
    this.set({ sample: s, trip: this.trip.toData(), status, error: '' });
  }

  /** Vitesse exacte fournie par le simulateur : affichée telle quelle, sans filtre. */
  mesurer(m: Mesure) {
    if (this.state.source !== 'simulateur') throw Error('mesurer() est réservé à la source « simulateur ».');
    if (!Number.isFinite(m.t) || !Number.isFinite(m.vitesse)) return;
    this.seen = performance.now(); this.paused = !!m.pause;
    const limit = m.limite === undefined ? this.state.limit : m.limite != null && Number.isFinite(m.limite) && m.limite > 0 ? m.limite : null;
    if (limit !== this.state.limit) this.set({ limit });
    const v = Math.abs(m.vitesse), l = this.last, lost = this.state.sample != null && this.state.sample.speed == null;
    if (m.pause) { if (this.state.status !== 'En pause') this.set({ status: 'En pause' }); return; }
    if (l && m.t <= l.t) return;
    const d = l ? m.t - l.t : 0;
    // Accélération lissée sur environ une demi-seconde ; inconnue après une interruption.
    const a = !l || lost || d > 5 ? null : l.a == null ? (v - l.v) / d : l.a + (d / (d + 0.5)) * ((v - l.v) / d - l.a);
    this.last = { t: m.t, v, a };
    this.show({ t: m.t * 1000, speed: v, ground: v, vz: null, accel: a, alt: null, heading: m.cap ?? null, acc: null, lat: null, lon: null, sats: null, derived: false, rejected: false }, 'Vitesse du simulateur');
  }
  private tick() {
    const s = this.state.sample;
    if (!s || s.speed == null || this.paused || performance.now() - this.seen < (this.state.source === 'gps' ? GPS_LOST : LOST)) return;
    this.set({ status: 'Signal perdu', sample: { ...s, speed: null, ground: null, accel: null, heading: null } });
  }
  setLimit(limit: number | null) { this.set({ limit }); }
  destroy() { this.stopSource(); clearInterval(this.clock); this.subs.clear(); }
}
