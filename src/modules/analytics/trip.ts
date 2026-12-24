import type { Sample, SourceId, TripData, TripPoint, VehicleId } from '../../types';
import { haversine } from '../geolocation/geo';

/** Cumule un trajet au fil des mesures. */
export class Trip implements TripData {
  id = ''; start = 0; end = 0; max = 0; maxAlt: number | null = null; maxAccel = 0; maxBrake = 0; distance = 0; moving = 0;
  points: TripPoint[] = [];
  private last: Sample | null = null;
  constructor(readonly vehicle: VehicleId, readonly source: SourceId) {}

  add(s: Sample): void {
    if (!this.id) { this.start = s.t; this.id = 't' + s.t; }
    this.end = s.t;
    if (s.speed != null && !s.rejected) this.max = Math.max(this.max, s.speed);
    if (s.accel != null && !s.rejected) { this.maxAccel = Math.max(this.maxAccel, s.accel); this.maxBrake = Math.max(this.maxBrake, -s.accel); }
    if (s.alt != null) this.maxAlt = Math.max(this.maxAlt ?? -Infinity, s.alt);
    const l = this.last;
    if (l) {
      const dt = (s.t - l.t) / 1000, a = l.ground ?? l.speed, b = s.ground ?? s.speed;
      if (dt <= 10) { if (a != null && b != null) { this.distance += ((a + b) / 2) * dt; if (a > 0 || b > 0) this.moving += dt; } }
      else if (l.lat != null && l.lon != null && s.lat != null && s.lon != null) {
        // Perte de signal (tunnel) : ligne droite entre les deux positions connues.
        const d = haversine({ lat: l.lat, lon: l.lon }, { lat: s.lat, lon: s.lon });
        if (d > 2 * Math.max(l.acc ?? 10, s.acc ?? 10)) { this.distance += d; this.moving += dt; }
      }
    }
    this.last = s;
    this.points.push([s.t, s.lat, s.lon, s.alt, s.speed]);
    if (this.points.length > 40000) this.points = this.points.filter((_, i) => i % 2 === 0);
  }
  toData(): TripData {
    const { id, vehicle, source, start, end, max, maxAlt, maxAccel, maxBrake, distance, moving, points } = this;
    return { id, vehicle, source, start, end, max, maxAlt, maxAccel, maxBrake, distance, moving, points };
  }
}
export const average = (t: Pick<TripData, 'distance' | 'moving'>) => (t.moving > 0 ? t.distance / t.moving : null);
export const duration = (t: Pick<TripData, 'start' | 'end'>) => (t.end - t.start) / 1000;

/** Total par mode : trajets réels enregistrés, plus la mesure en cours. Les simulations sont exclues. */
export function totals(trips: TripData[], current: TripData | null = null): Map<VehicleId, { distance: number; count: number }> {
  const out = new Map<VehicleId, { distance: number; count: number }>();
  for (const t of [...trips.filter((x) => x.id !== current?.id), ...(current ? [current] : [])]) {
    if (t.source === 'demo') continue;
    const r = out.get(t.vehicle) ?? { distance: 0, count: 0 };
    out.set(t.vehicle, { distance: r.distance + t.distance, count: r.count + 1 });
  }
  return out;
}
