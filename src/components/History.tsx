import { useState } from 'react';
import type { TripData } from '../types';
import type { State } from '../services/session';
import { session } from '../hooks/useSession';
import { VEHICLES } from '../modules/vehicles/vehicles';
import { duration } from '../modules/analytics/trip';
import { download, FORMATS, type FormatId } from '../modules/history/export';
import { EMBEDDED } from '../services/device';
import { clock, distance, fr, speedText, when } from '../utils/format';

function Row({ t, busy }: { t: TripData; busy: boolean }) {
  const [sure, setSure] = useState(false), v = VEHICLES[t.vehicle];
  const see = (f: () => void) => { f(); document.getElementById('carte')?.scrollIntoView({ block: 'start' }); };
  return (
    <li>
      <div className="grow basis-72">
        <b className="block text-[19px]">{v.name}, {distance(t.distance)}{t.source === 'demo' && ' (simulation)'}</b>
        <span className="dim">{when(t.start)}, {clock(duration(t))}, max {speedText(t.max, v.unit, v, 0)}, accélération max {fr(t.maxAccel, 1)} m/s², freinage max {fr(t.maxBrake, 1)} m/s²</span>
      </div>
      <div className="flex flex-wrap gap-2">
        <button disabled={busy} onClick={() => see(() => session.view(t))}>Voir</button>
        <button disabled={busy} onClick={() => { session.replay(t); scrollTo({ top: 0 }); }}>Rejouer</button>
        {!EMBEDDED && <select aria-label="Exporter ce trajet" value="" onChange={(e) => download(t, e.target.value as FormatId)}>
          <option value="" disabled>Exporter</option>{Object.keys(FORMATS).map((f) => <option key={f} value={f}>{f.toUpperCase()}</option>)}
        </select>}
        <button disabled={busy} onClick={() => (sure ? void session.remove(t.id) : setSure(true))} onBlur={() => setSure(false)}>{sure ? 'Confirmer ?' : 'Supprimer'}</button>
      </div>
    </li>
  );
}
export function History({ s }: { s: State }) {
  return (
    <section>
      <div className="head"><h2>Trajets enregistrés</h2></div>
      <ul id="trips">
        {s.trips.map((t) => <Row key={t.id} t={t} busy={s.mode === 'live'} />)}
        {!s.trips.length && <li className="empty dim">Aucun trajet pour l’instant. Chaque mesure de plus de 5 secondes est enregistrée ici.</li>}
      </ul>
    </section>
  );
}
