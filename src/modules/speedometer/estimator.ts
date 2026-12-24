import type { Fix, Sample, Vehicle } from '../../types';
import { bearing, haversine } from '../geolocation/geo';

interface Past { t: number; lat: number; lon: number; acc: number }
interface Measure { v: number; sd: number; heading: number | null }
interface Climb { t: number; h: number; v: number; a: number; b: number; c: number; n: number }

/** Transforme des mesures brutes en vitesse filtrée (filtre de Kalman, rejet des sauts, seuil d'immobilité). */
export class Estimator {
  private v: number | null = null;
  private P = 0;
  private t: number | null = null;
  private hist: Past[] = [];
  private rejected = 0;
  private z: Climb | null = null;
  private prev: { t: number; v: number } | null = null;
  private accel: number | null = null;
  constructor(private readonly p: Vehicle) {}

  /** Vitesse déduite des positions : la base s'allonge tant que le déplacement reste noyé dans l'imprécision. */
  private derive(f: Fix): Measure | null {
    if (f.lat == null || f.lon == null) return null;
    const acc = f.acc ?? 10, here = { t: f.t, lat: f.lat, lon: f.lon, acc };
    if (acc > 200) return null;
    this.hist = this.hist.filter((h) => f.t - h.t <= (this.p.onFoot ? 30000 : 12000) && f.t > h.t);
    let out: Measure | null = null;
    for (const h of [...this.hist].reverse()) {
      const d = haversine(h, here), noise = Math.max(acc, h.acc), dt = (f.t - h.t) / 1000;
      if (d >= 1.5 * noise) { out = { v: d / dt, sd: Math.max(0.5, (0.5 * noise) / dt), heading: bearing(h, here) }; break; }
    }
    const oldest = this.hist[0];
    if (!out && oldest && f.t - oldest.t >= 3000) out = { v: 0, sd: 0.7, heading: null };
    this.hist.push(here);
    return out;
  }

  /** Vitesse verticale : fournie, sinon déduite de l'altitude par un filtre altitude-vitesse. */
  private vertical(f: Fix): number | null {
    if (f.vz != null) return f.vz;
    if (f.alt == null) { this.z = null; return null; }
    const r = Math.max(2, (f.altAcc ?? 8) / 2) ** 2, z = this.z, dt = z ? (f.t - z.t) / 1000 : 0;
    if (!z || dt > 10) { this.z = { t: f.t, h: f.alt, v: 0, a: r, b: 0, c: 40 * this.p.amax, n: 1 }; return null; }
    const q = (this.p.amax / 4) ** 2, h = z.h + z.v * dt;
    const a = z.a + 2 * dt * z.b + dt * dt * z.c + (q * dt ** 4) / 4, b = z.b + dt * z.c + (q * dt ** 3) / 2, c = z.c + q * dt * dt;
    const k = a / (a + r), g = b / (a + r), e = f.alt - h;
    this.z = { t: f.t, h: h + k * e, v: z.v + g * e, a: (1 - k) * a, b: (1 - k) * b, c: c - g * b, n: z.n + 1 };
    return this.z.n >= 3 ? this.z.v : null;
  }

  /** Rend true si la mesure est un saut invraisemblable, ignoré (trois fois de suite au plus). */
  private correct(m: Measure, dt: number): boolean {
    const R = m.sd ** 2;
    if (this.v == null) { this.v = m.v; this.P = R; this.rejected = 0; return false; }
    const P = this.P + ((this.p.amax / 2) * dt) ** 2;
    if (Math.abs(m.v - this.v) > 1.5 * this.p.amax * dt + 3 * m.sd && this.rejected < 3) { this.rejected++; this.P = P; return true; }
    if (this.rejected >= 3) { this.v = m.v; this.P = R; this.prev = null; }
    else { const k = P / (P + R); this.v += k * (m.v - this.v); this.P = (1 - k) * P; }
    this.rejected = 0;
    return false;
  }

  push(f: Fix): Sample | null {
    if (!Number.isFinite(f.t) || (this.t != null && f.t <= this.t)) return null;
    const dt = this.t == null ? 0 : (f.t - this.t) / 1000;
    if (dt > 15) { this.v = null; this.hist = []; }
    let m: Measure | null, derived = false, heading = f.heading ?? null;
    if (f.total != null) m = { v: f.total, sd: 0.3, heading: null };
    else {
      const d = this.derive(f);
      if (f.speed != null && f.speed >= 0) m = { v: f.speed, sd: 0.4, heading: null };
      else { derived = true; m = d; heading ??= d?.heading ?? null; }
    }
    const vz = this.vertical(f);
    this.t = f.t;
    const rejected = m ? this.correct(m, dt) : false;
    const raw = this.v == null ? null : Math.max(0, this.v), h = raw == null ? null : raw < this.p.dead ? 0 : raw;
    const speed = h == null ? null : this.p.vert && f.total == null && vz != null && Math.abs(vz) > 1.5 ? Math.hypot(h, vz) : h;
    if (speed == null) { this.prev = null; this.accel = null; }
    else if (!rejected) {
      if (this.prev && f.t - this.prev.t < 5000) {
        const d = (f.t - this.prev.t) / 1000, now = (speed - this.prev.v) / d;
        this.accel = this.accel == null ? now : this.accel + (d / (d + 0.6)) * (now - this.accel);
      } else this.accel = null;
      this.prev = { t: f.t, v: speed };
    }
    return { t: f.t, speed, ground: f.total != null ? null : h, vz, accel: this.accel, alt: f.alt ?? null, heading: h ? heading : null,
      acc: f.acc ?? null, lat: f.lat ?? null, lon: f.lon ?? null, sats: f.sats ?? null, derived, rejected };
  }
}
