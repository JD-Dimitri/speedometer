import type { LatLon } from '../../types';
const R = 6371008.8;
const rad = (d: number) => (d * Math.PI) / 180, deg = (r: number) => (r * 180) / Math.PI;

export function haversine(a: LatLon, b: LatLon): number {
  const s = Math.sin(rad(b.lat - a.lat) / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(rad(b.lon - a.lon) / 2) ** 2;
  return 2 * R * Math.asin(Math.min(1, Math.sqrt(s)));
}
export function bearing(a: LatLon, b: LatLon): number {
  const dl = rad(b.lon - a.lon), p = rad(a.lat), q = rad(b.lat);
  return (deg(Math.atan2(Math.sin(dl) * Math.cos(q), Math.cos(p) * Math.sin(q) - Math.sin(p) * Math.cos(q) * Math.cos(dl))) + 360) % 360;
}
export function move(p: LatLon, brg: number, d: number): LatLon {
  const a = d / R, la = rad(p.lat), t = rad(brg);
  const lb = Math.asin(Math.sin(la) * Math.cos(a) + Math.cos(la) * Math.sin(a) * Math.cos(t));
  const lo = rad(p.lon) + Math.atan2(Math.sin(t) * Math.sin(a) * Math.cos(la), Math.cos(a) - Math.sin(la) * Math.sin(lb));
  return { lat: deg(lb), lon: ((deg(lo) + 540) % 360) - 180 };
}
export function signalQuality(acc: number | null): string | null {
  return acc == null ? null : acc <= 5 ? 'excellent' : acc <= 15 ? 'bon' : acc <= 50 ? 'moyen' : 'faible';
}
