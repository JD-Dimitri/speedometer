import type { Fix, VehicleId } from '../../types';
import { move } from '../geolocation/geo';

/** [vitesse de croisière m/s, latitude, longitude, période s, altitude m] */
const COURSE: Record<VehicleId, [number, number, number, number, number]> = {
  car: [36, 48.8566, 2.3522, 60, 40], moto: [40, 43.6045, 1.444, 60, 150], truck: [24, 45.75, 4.85, 80, 170], bus: [14, 47.218, -1.553, 40, 20],
  walk: [1.5, 48.8638, 2.327, 60, 35], run: [3.4, 48.8638, 2.327, 60, 35],
  swim: [1.1, 43.268, 5.37, 60, 0], horse: [6, 49.187, 2.46, 60, 60], skate: [6, 48.8566, 2.3522, 60, 35], ski: [14, 45.297, 6.58, 40, 2300],
  jetski: [18, 43.24, 5.25, 40, 0], ship: [9, 49.7, -0.5, 120, 0], kayak: [2, 44.33, 6.2, 60, 480], sail: [4, 47.55, -2.9, 90, 0],
  bike: [8, 45.899, 6.129, 60, 450], train: [83, 47.0, 4.4, 120, 250], boat: [11, 43.24, 5.25, 60, 0], drone: [15, 44.84, -0.58, 40, 30],
  heli: [62, 45.92, 6.87, 90, 1800], plane: [235, 45.2, 1.2, 150, 9500], rocket: [0, 5.239, -52.768, 0, 0],
};

/** Données SIMULÉES pour la démonstration. */
export class Demo {
  private s = 0; private h = 0; private vz = 0; private pos;
  constructor(private readonly k: VehicleId) { const [, lat, lon] = COURSE[k]; this.pos = { lat, lon }; }
  step(dt: number, now: number): Fix {
    this.s += dt;
    if (this.k === 'rocket') return this.rocket(dt, now);
    const s = this.s, [v, , , period, alt] = COURSE[this.k], hover = this.k === 'drone' || this.k === 'heli';
    const speed = Math.max(0, v * (1 - Math.exp((-s * 8) / period)) * (0.78 + 0.2 * Math.sin((s * 6.283) / period) + 0.03 * Math.sin(s * 1.7)));
    const heading = (400 + 70 * Math.sin(s / (period * 0.9)) + 25 * Math.sin(s / 11)) % 360;
    this.pos = move(this.pos, heading, speed * dt);
    return { t: now, ...this.pos, acc: 5, speed, vz: hover ? 1.8 * Math.cos(s / 6) : 0, alt: alt + (hover ? 10.8 * Math.sin(s / 6) : 0), heading, sats: 12 };
  }
  /** 12 s de poussée, vol balistique, puis parachute. */
  private rocket(dt: number, now: number): Fix {
    if (this.s > 3) {
      const drag = this.vz < 0 && this.h < 9000 ? Math.min(60, 0.02 * this.vz ** 2) : 0;
      this.vz += (this.s < 15 ? 38 : drag - 9.80665) * dt;
      this.h += this.vz * dt;
      if (this.h <= 0) { this.h = 0; this.vz = 0; if (this.s > 20) this.s = 0; }
    }
    const speed = this.h > 0 ? 25 : 0;
    this.pos = move(this.pos, 70, speed * dt);
    return { t: now, ...this.pos, acc: 5, speed, vz: this.vz, alt: this.h, heading: 70, sats: 12 };
  }
}
