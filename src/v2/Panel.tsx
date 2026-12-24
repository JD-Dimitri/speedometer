import { useSyncExternalStore } from 'react';
import { VEHICLES } from '../modules/vehicles/vehicles';
import { average, duration } from '../modules/analytics/trip';
import { Dial } from '../components/Dial';
import { clock, decimals, distance, fr, speedText } from '../utils/format';
import type { Meter } from './meter';
import { useScale } from './useScale';
import { RollingPicker } from './RollingPicker';

const TAGS = { simulateur: 'SIMULATEUR', demo: 'SIMULATION', gps: '' };

/** Compteur compact du module intégré. */
export function Panel({ meter, choice }: { meter: Meter; choice: boolean }) {
  const s = useSyncExternalStore(meter.subscribe, meter.snapshot), v = VEHICLES[s.vehicle], t = s.trip, digits = decimals('kmh', v);
  const speed = s.sample?.speed ?? null, shown = speed == null ? null : speed * 3.6, text = !s.sample ? '0' : shown == null ? '–' : fr(shown, digits);
  // Même arrondi que le chiffre affiché : pas d'alerte à « 50 » pour une limite de 50.
  const over = shown != null && s.limit != null && +shown.toFixed(digits) > s.limit;
  const scale = useScale(s.vehicle, v.max * 3.6, (t?.max ?? 0) * 3.6), sp = (x: number | null) => speedText(x, 'kmh', v, 0), a = s.sample?.accel ?? null;
  const rows: [string, string, string][] = [
    ['max', 'Vitesse max', t ? sp(t.max) : '–'], ['avg', 'Moyenne en mouvement', t ? sp(average(t)) : '–'],
    ['dist', 'Distance', t ? distance(t.distance) : '–'], ['dur', 'Durée', t ? clock(duration(t)) : '–'],
    ['accel', a != null && a < -0.05 ? 'Décélération' : 'Accélération', a == null ? '–' : `${fr(Math.abs(a) < 0.05 ? 0 : Math.abs(a), 1)} m/s²`],
  ];
  return (
    <div className={'panel ' + (over ? 'alert' : '')}>
      {choice && <RollingPicker value={s.vehicle} locked={false} onChange={(k) => meter.restart(k)} />}
      <div className="body">
        <Dial scale={scale} text={text} unit="kmh" tag={TAGS[s.source]} vehicle={s.vehicle} value={shown} limit={s.limit} trip={t ? distance(t.distance) : ''} second={s.limit == null ? '' : `Limite ${fr(s.limit)}`} />
        <dl>{rows.map(([id, k, x]) => <div key={id}><dt>{k}</dt><dd id={'r-' + id}>{x}</dd></div>)}</dl>
      </div>
      <p id="status">{s.error || s.status}</p>
    </div>
  );
}
