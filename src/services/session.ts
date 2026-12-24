import type { Fix, LatLon, Sample, SourceId, TripData, VehicleId } from '../types';
import { Estimator } from '../modules/speedometer/estimator';
import { Trip } from '../modules/analytics/trip';
import { Demo } from '../modules/simulation/demo';
import { VEHICLES } from '../modules/vehicles/vehicles';
import { watchDevice } from '../modules/geolocation/deviceGps';
import { openSerial } from '../modules/telemetry/serial';
import { deleteTrip, listTrips, saveTrip } from '../modules/history/db';
import { EMBEDDED, keepAwake, unlockAudio } from './device';
import { fr } from '../utils/format';

export type Mode = 'idle' | 'live' | 'replay';
/** off : pas de recherche ; file : le navigateur interdit le GPS à cette adresse. */
export type Locating = 'off' | 'wait' | 'ok' | 'denied' | 'file' | 'none';
export interface State {
  /** Position réelle de l'appareil, connue même sans mesure. */ here: (LatLon & { acc: number | null }) | null; locating: Locating;
  mode: Mode; source: SourceId; vehicle: VehicleId; status: string; message: string; sample: Sample | null;
  /** Trajet en cours, terminé, consulté ou relu. */ trip: TripData | null;
  /** Tracé affiché : chaque élément est un point utile, pas le bruit à l'arrêt. */ track: LatLon[];
  series: { t: number; v: number | null; alt: number | null }[];
  trips: TripData[]; replayRate: number;
}
const WINDOW = 300000, NO_STORAGE = 'Les trajets ne peuvent pas être enregistrés dans ce navigateur (navigation privée ou mémoire pleine).';

/** Pilote la mesure indépendamment de React ; l'interface s'y abonne. */
export class Session {
  state: State = { here: null, locating: 'off', mode: 'idle', source: 'gps', vehicle: 'car', status: 'Prêt', message: '', sample: null, trip: null, track: [], series: [], trips: [], replayRate: 5 };
  private subs = new Set<() => void>();
  private trip: Trip | null = null;
  private est: Estimator | null = null;
  private stopSource: () => void = () => {};
  private run = 0;
  private seen = 0;
  private saved = 0;
  private unwatch: (() => void) | null = null;

  constructor() {
    setInterval(() => this.tick(), 1000);
    document.addEventListener('visibilitychange', () => {
      if (this.state.mode !== 'live') { // inutile de solliciter le GPS en arrière-plan
        if (document.hidden) { this.unwatch?.(); this.unwatch = null; } else if (['ok', 'wait', 'none'].includes(this.state.locating)) this.locate();
        return;
      }
      if (document.hidden) void this.save(); else void keepAwake(true);
    });
    addEventListener('pagehide', () => { if (this.state.mode === 'live') void this.save(); });
    void this.refresh();
    if (!EMBEDDED) this.locate();
  }
  subscribe = (f: () => void) => { this.subs.add(f); return () => { this.subs.delete(f); }; };
  snapshot = () => this.state;
  private set(p: Partial<State>) { this.state = { ...this.state, ...p }; this.subs.forEach((f) => f()); }
  private async refresh() { try { this.set({ trips: await listTrips() }); } catch { this.set({ message: NO_STORAGE }); } }

  /** Suit la position de l'appareil ; la mesure par GPS utilise le même suivi. Rend un message si c'est impossible. */
  locate(): string | null {
    this.unwatch?.(); this.unwatch = null;
    try {
      this.unwatch = watchDevice((f) => {
        if (f.lat != null && f.lon != null) this.set({ here: { lat: f.lat, lon: f.lon, acc: f.acc ?? null }, locating: 'ok' });
        if (this.state.source === 'gps') this.onFix(f);
      }, (code) => this.onGpsError(code));
      if (this.state.locating !== 'ok') this.set({ locating: 'wait' });
      return null;
    } catch (e) { this.set({ locating: 'file' }); return (e as Error).message; }
  }
  private onGpsError(code: number) {
    const measuring = this.state.mode === 'live' && this.state.source === 'gps';
    if (code === 1) {
      const web = location.protocol.startsWith('http');
      this.unwatch?.(); this.unwatch = null;
      this.set({ here: null, locating: web ? 'denied' : 'file' });
      if (measuring) void this.stop().then(() => this.set({ message: web ? 'L’accès à la position est refusé. Autorisez la localisation pour cette page dans les réglages du navigateur, puis redémarrez la mesure.' : 'Le navigateur refuse le GPS à une page ouverte comme un fichier.' }));
      return;
    }
    if (!this.state.here) this.set({ locating: 'none' });
    if (measuring && !this.state.sample) this.set({ message: 'Pas encore de position. Vérifiez que la localisation est activée et placez-vous à ciel ouvert.' });
  }

  async start(vehicle: VehicleId, source: SourceId, baud = 9600) {
    this.halt();
    const run = ++this.run;
    unlockAudio(); void keepAwake(true);
    this.trip = new Trip(vehicle, source); this.est = new Estimator(VEHICLES[vehicle]); this.seen = this.saved = performance.now();
    this.set({ mode: 'live', vehicle, source, sample: null, trip: null, track: [], series: [], message: '', status: source === 'gps' ? 'Recherche du signal GPS…' : 'Connexion…' });
    try {
      const stop = await this.open(source, vehicle, baud);
      if (run === this.run) this.stopSource = stop; else stop();
    } catch (e) { if (run === this.run) { await this.stop(); this.set({ message: (e as Error).message }); } }
  }

  private async open(source: SourceId, vehicle: VehicleId, baud: number): Promise<() => void> {
    if (source === 'gps') { const refused = this.locate(); if (refused) throw Error(refused); return () => {}; }
    if (source === 'serial') return openSerial(baud, {
      fix: (f) => this.onFix(f),
      state: (p) => {
        if (!p.valid && p.bad > 15) this.set({ message: 'Données illisibles : essayez un autre débit de récepteur.' });
        else if (p.noFix) this.set({ status: 'Récepteur actif, satellites en cours de recherche…' });
      },
      end: () => { void this.stop().then(() => this.set({ message: 'Le récepteur a été débranché. Le trajet est enregistré.' })); },
    });
    const demo = new Demo(vehicle);
    let last = performance.now();
    const id = setInterval(() => { const now = performance.now(), dt = Math.min(1, (now - last) / 1000); last = now; this.onFix(demo.step(dt, Date.now())); }, 200);
    return () => clearInterval(id);
  }

  private onFix(f: Fix) {
    if (this.state.mode !== 'live' || !this.est || !this.trip) return;
    const s = this.est.push(f);
    if (!s) return;
    this.seen = performance.now();
    this.trip.add(s);
    this.show(s, this.trip.toData(), this.label(s));
    if (this.state.message) this.set({ message: '' });
  }
  private label(s: Sample): string {
    const { source } = this.state;
    if (source === 'demo') return 'Démonstration : valeurs simulées';
    if (s.speed == null) return 'Position reçue, calcul de la vitesse…';
    if (s.derived && (s.acc ?? 0) > 50) return 'Position trop imprécise pour une vitesse fiable';
    if (source === 'gps' && s.speed > 480) return 'Proche du plafond des récepteurs GPS';
    if (s.derived) return 'Vitesse calculée d’après les positions';
    return source === 'gps' ? 'GPS actif' : 'Récepteur actif' + (s.sats ? `, ${s.sats} satellites` : '');
  }
  private show(s: Sample, trip: TripData, status: string) {
    let { track } = this.state;
    if (s.lat != null && s.lon != null && (!track.length || (s.speed ?? 0) > 0)) track = [...track, { lat: s.lat, lon: s.lon }];
    this.set({ sample: s, trip, track, status, series: [...this.state.series.filter((p) => p.t >= s.t - WINDOW), { t: s.t, v: s.speed, alt: s.alt }] });
  }

  private tick() {
    if (this.state.mode !== 'live') return;
    const s = this.state.sample, now = performance.now(), age = now - this.seen;
    if (now - this.saved > 30000) { this.saved = now; void this.save(); }
    if (!s || age <= (s.derived ? 15000 : 6000)) return;
    const lost = `Signal perdu depuis ${fr(age / 1000)} s`;
    if (s.speed == null) this.set({ status: lost });
    else this.set({ status: lost, sample: { ...s, speed: null, ground: null, vz: null, accel: null, heading: null }, series: [...this.state.series, { t: s.t + 1, v: null, alt: null }] });
  }
  private halt() { this.run++; this.stopSource(); this.stopSource = () => {}; void keepAwake(false); }

  async stop() {
    const { mode } = this.state;
    if (mode === 'idle') return;
    this.halt();
    this.set({ mode: 'idle', status: this.trip?.id || mode === 'replay' ? (mode === 'replay' ? 'Relecture arrêtée' : 'Mesure arrêtée') : 'Prêt' });
    if (mode === 'live') { await this.save(); await this.refresh(); }
  }
  private async save() {
    const t = this.trip;
    if (!t?.id || t.end - t.start < 5000) return;
    try { await saveTrip(t.toData()); } catch { this.set({ message: NO_STORAGE }); }
  }

  /** Affiche un trajet enregistré en entier. */
  view(t: TripData) {
    if (this.state.mode === 'live') return;
    this.halt();
    this.set({ mode: 'idle', vehicle: t.vehicle, source: t.source, trip: t, sample: null, series: [], message: '', status: 'Trajet enregistré', track: t.points.flatMap(([, lat, lon]) => (lat == null || lon == null ? [] : [{ lat, lon }])) });
  }
  /** Rejoue un trajet enregistré en accéléré. */
  replay(t: TripData) {
    if (this.state.mode === 'live') return;
    this.halt();
    this.set({ mode: 'replay', vehicle: t.vehicle, source: t.source, trip: null, sample: null, series: [], track: [], message: '', status: 'Relecture' });
    const again = new Trip(t.vehicle, t.source), est = new Estimator({ ...VEHICLES[t.vehicle], amax: 1e6, dead: 0, vert: false });
    let i = 0, at = t.start, prev = performance.now();
    const id = setInterval(() => {
      const now = performance.now(); at += (now - prev) * this.state.replayRate; prev = now;
      while (i < t.points.length && t.points[i]![0] <= at) {
        const [time, lat, lon, alt, v] = t.points[i++]!;
        const s = v == null ? null : est.push({ t: time, lat, lon, alt, speed: v });
        const shown: Sample = { t: time, speed: v, ground: v, vz: null, accel: s?.accel ?? null, alt, heading: null, acc: null, lat, lon, sats: null, derived: false, rejected: false };
        again.add(shown);
        this.show(shown, again.toData(), 'Relecture');
      }
      if (i >= t.points.length) { this.view(t); this.set({ status: 'Relecture terminée' }); }
    }, 100);
    this.stopSource = () => clearInterval(id);
  }
  setReplayRate(replayRate: number) { this.set({ replayRate }); }
  async remove(id: string) {
    try { await deleteTrip(id); } catch { this.set({ message: NO_STORAGE }); }
    if (this.state.mode === 'idle' && this.state.trip?.id === id) this.set({ trip: null, track: [], sample: null, series: [] });
    await this.refresh();
  }
  clear() { if (this.state.mode === 'idle') this.set({ trip: null, track: [], sample: null, series: [], status: 'Prêt' }); }
}
