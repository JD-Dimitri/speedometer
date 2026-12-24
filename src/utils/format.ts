import type { UnitId, Vehicle } from '../types';
import { convert, UNITS } from '../modules/speedometer/units';
export const fr = (x: number, d = 0) => x.toLocaleString('fr-FR', { minimumFractionDigits: d, maximumFractionDigits: d });
export const decimals = (u: UnitId, v: Vehicle) => (u === 'mach' ? 2 : v.fine ? 1 : 0);
export const distance = (m: number) => (m < 1000 ? fr(m) + ' m' : fr(m / 1000, m < 1e5 ? 2 : 0) + ' km');
export function clock(s: number): string {
  s = Math.max(0, Math.floor(s));
  const h = Math.floor(s / 3600), p = (x: number) => String(x).padStart(2, '0');
  return (h ? h + ':' : '') + p(Math.floor(s / 60) % 60) + ':' + p(s % 60);
}
export function speedText(v: number | null, u: UnitId, veh: Vehicle, alt: number | null): string {
  const c = convert(v, u, alt);
  return c == null ? '–' : u === 'mach' ? 'Mach ' + fr(c, 2) : `${fr(c, decimals(u, veh))} ${UNITS[u].label}`;
}
/** Allure en minutes pour `per` mètres ; rien sous 1 km/h, où elle n'a pas de sens. */
export const pace = (v: number, per = 1000) => (v < 0.28 ? '' : `${clock(Math.round(per / v))} min/${per === 1000 ? 'km' : per + ' m'}`);
export const when = (t: number) => new Date(t).toLocaleString('fr-FR', { day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' });
export const compass = (h: number) => `${fr(Math.round(h) % 360)}° ${['N', 'NE', 'E', 'SE', 'S', 'SO', 'O', 'NO'][Math.round(h / 45) % 8]}`;
