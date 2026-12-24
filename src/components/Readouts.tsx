import type { Sample, TripData, UnitId, VehicleId } from '../types';
import { VEHICLES } from '../modules/vehicles/vehicles';
import { average, duration } from '../modules/analytics/trip';
import { signalQuality } from '../modules/geolocation/geo';
import { clock, compass, distance, fr, speedText } from '../utils/format';

export function Readouts({ sample: s, trip: t, total, unit, vehicle }: { sample: Sample | null; trip: TripData | null; total: number; unit: UnitId; vehicle: VehicleId }) {
  const v = VEHICLES[vehicle], sp = (x: number | null) => speedText(x, unit, v, s?.alt ?? 0), sign = (x: number, d = 1) => (x > 0.05 ? '+' : '') + fr(Math.abs(x) < 0.05 ? 0 : x, d);
  const rows: [string, string, string][] = [
    ['dist', 'Distance parcourue', t ? distance(t.distance) : '–'],
    ['total', `Total ${v.name}`, distance(total)],
    ['max', 'Vitesse max', t ? sp(t.max) : '–'],
    ['avg', 'Moyenne en mouvement', t ? sp(average(t)) : '–'],
    ['dur', 'Durée', t ? clock(duration(t)) : '–'],
    ['accel', s?.accel != null && s.accel < -0.05 ? 'Décélération' : 'Accélération', s?.accel == null ? '–' : sign(s.accel) + ' m/s²'],
    ['alt', 'Altitude', s?.alt == null ? '–' : vehicle === 'plane' || vehicle === 'heli' ? fr(s.alt / 0.3048) + ' ft' : fr(s.alt) + ' m'],
    ['vz', 'Vitesse verticale', s?.vz == null ? '–' : sign(s.vz) + ' m/s'],
    ['head', 'Cap', s?.heading == null ? '–' : compass(s.heading)],
    ['acc', 'Précision GPS', s?.acc == null ? '–' : `± ${fr(s.acc)} m, ${signalQuality(s.acc)}`],
  ];
  return <dl className="reads grid grid-cols-2 gap-x-5 gap-y-3">{rows.map(([id, k, x]) => <div key={id}><dt>{k}</dt><dd id={'r-' + id}>{x}</dd></div>)}</dl>;
}
