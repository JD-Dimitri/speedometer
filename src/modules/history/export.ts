import type { TripData } from '../../types';
import { VEHICLES } from '../vehicles/vehicles';
import { average, duration } from '../analytics/trip';
const iso = (t: number) => new Date(t).toISOString();
const origin = (t: TripData) => (t.source === 'demo' ? 'SIMULATION' : t.source);

export function toGpx(t: TripData): string {
  const pts = t.points.flatMap(([at, lat, lon, alt, v]) => lat == null || lon == null ? [] : [`<trkpt lat="${lat.toFixed(7)}" lon="${lon.toFixed(7)}">` +
    (alt == null ? '' : `<ele>${alt.toFixed(1)}</ele>`) + `<time>${iso(at)}</time>` +
    (v == null ? '' : `<extensions><speed>${v.toFixed(2)}</speed></extensions>`) + '</trkpt>']).join('\n');
  return `<?xml version="1.0" encoding="UTF-8"?>\n<gpx version="1.1" creator="SPEEDOMETER" xmlns="http://www.topografix.com/GPX/1/1">\n<trk><name>${VEHICLES[t.vehicle].name}${t.source === 'demo' ? ' (SIMULATION)' : ''}</name><trkseg>\n${pts}\n</trkseg></trk>\n</gpx>\n`;
}
/** CSV lisible par un tableur français : point-virgule et virgule décimale. */
export function toCsv(t: TripData): string {
  const n = (x: number | null, d: number) => (x == null ? '' : x.toFixed(d).replace('.', ','));
  return '\ufeffheure_utc;latitude;longitude;altitude_m;vitesse_ms;vitesse_kmh;source\r\n' + t.points.map(([at, lat, lon, alt, v]) =>
    [iso(at), n(lat, 7), n(lon, 7), n(alt, 1), n(v, 2), n(v == null ? null : v * 3.6, 1), origin(t)].join(';')).join('\r\n') + '\r\n';
}
export function toJson(t: TripData): string {
  return JSON.stringify({ format: 'speedometer-trip', version: 1, vehicle: t.vehicle, source: origin(t), start: iso(t.start), end: iso(t.end),
    units: { speed: 'm/s', altitude: 'm', distance: 'm', duration: 's', acceleration: 'm/s2' }, distance: t.distance, duration: duration(t), averageSpeed: average(t),
    maxSpeed: t.max, maxAltitude: t.maxAlt, maxAcceleration: t.maxAccel, maxBraking: t.maxBrake,
    points: t.points.map(([at, lat, lon, altitude, speed]) => ({ time: iso(at), lat, lon, altitude, speed })) }, null, 1);
}
export const FORMATS = { gpx: { make: toGpx, type: 'application/gpx+xml' }, csv: { make: toCsv, type: 'text/csv' }, json: { make: toJson, type: 'application/json' } };
export type FormatId = keyof typeof FORMATS;

export function download(t: TripData, id: FormatId): void {
  const a = document.createElement('a'), d = new Date(t.start), p = (x: number) => String(x).padStart(2, '0');
  a.href = URL.createObjectURL(new Blob([FORMATS[id].make(t)], { type: FORMATS[id].type }));
  a.download = `speedometer-${d.getFullYear()}${p(d.getMonth() + 1)}${p(d.getDate())}-${p(d.getHours())}${p(d.getMinutes())}.${id}`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 5000);
}
