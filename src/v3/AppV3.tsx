import { useEffect, useMemo, useRef, useState } from 'react';
import type { SourceId, UnitId } from '../types';
import { session, useSession } from '../hooks/useSession';
import { useSetting } from '../hooks/useSetting';
import { VEHICLES } from '../modules/vehicles/vehicles';
import { convert, toMs, UNIT_IDS, UNITS } from '../modules/speedometer/units';
import { scaleFor } from '../modules/speedometer/scale';
import { alarm, EMBEDDED } from '../services/device';
import { totals } from '../modules/analytics/trip';
import { decimals, distance, fr, pace } from '../utils/format';
import { Dial } from '../components/Dial';
import { Readouts } from '../components/Readouts';
import { MapPanel } from '../components/MapPanel';
import { SpeedChart } from '../components/SpeedChart';
import { History } from '../components/History';
import { Distances } from '../components/Distances';
import { Guard } from '../components/Guard';
import { Hud } from '../components/Hud';
import { FactsV3 } from './FactsV3';
import { FlyingPicker } from './FlyingPicker';
import { isFlying, type FlyingId } from './flying';

const THEME = { air: '#1f69ad', space: '#43256b' };
const PREVIEW = 'Aperçu avec des valeurs simulées : cette page n’a pas accès au GPS. La mesure réelle se fait dans l’application ouverte par une adresse https://.';

export function AppV3() {
  const s = useSession(), live = s.mode === 'live', on = s.mode !== 'idle';
  const [saved, setVehicle] = useSetting<FlyingId>('v3.vehicle', 'plane');
  const [units, setUnits] = useSetting<Partial<Record<FlyingId, UnitId>>>('v3.units', {});
  const [limits, setLimits] = useSetting<Partial<Record<FlyingId, number | null>>>('v3.limits', {});
  const [source, setSource] = useState<SourceId>(EMBEDDED ? 'demo' : 'gps'), [baud, setBaud] = useState(9600), [hud, setHud] = useState(false);
  const vehicle: FlyingId = on && isFlying(s.vehicle) ? s.vehicle : isFlying(saved) ? saved : 'plane', v = VEHICLES[vehicle];
  const unit = units[vehicle] ?? v.unit, limit = limits[vehicle] ?? null;
  const speed = on ? s.sample?.speed ?? null : null, alt = s.sample?.alt ?? 0, shown = convert(speed, unit, alt);
  const text = !on ? '0' : shown == null ? '–' : fr(shown, decimals(unit, v));
  const tag = !on ? '' : s.mode === 'replay' ? 'RELECTURE' : s.source === 'demo' ? 'SIMULATION' : '';
  const over = live && speed != null && limit != null && speed > limit;

  // L'échelle grandit avec la vitesse maximale du trajet, sans jamais osciller.
  const peak = convert(on ? s.trip?.max ?? 0 : 0, unit, alt) ?? 0, base = convert(v.max, unit) ?? 1;
  const wanted = scaleFor(Math.max(base, peak > base * 0.98 ? peak * 1.12 : 0)).top, held = useRef({ key: '', top: 0 });
  const key = vehicle + unit + s.mode;
  if (held.current.key !== key || wanted > held.current.top) held.current = { key, top: wanted };
  const top = held.current.top, scale = useMemo(() => scaleFor(top), [top]);

  useEffect(() => { if (over) alarm(); }, [over]);
  useEffect(() => { document.querySelector<HTMLMetaElement>('meta[name=theme-color]')!.content = THEME[v.medium === 'space' ? 'space' : 'air']; }, [v.medium]);
  useEffect(() => { if (EMBEDDED) void session.start(vehicle, 'demo'); }, []);

  const choose = (k: FlyingId) => { setVehicle(k); if (s.mode === 'replay') void session.stop().then(() => session.clear()); else if (live) void session.start(k, 'demo'); else session.clear(); };
  // La saisie de l'alerte garde le texte tapé ; la valeur est stockée en m/s.
  const [draft, setDraft] = useState<string | null>(null);
  const limitText = draft ?? (limit == null ? '' : String(+convert(limit, unit)!.toFixed(unit === 'mach' ? 2 : 1)));
  // La V1, ouverte à la même adresse, partage le stockage : seuls les vols sont montrés ici.
  const trips = s.trips.filter((t) => isFlying(t.vehicle));
  const running = live ? s.trip : null, total = totals(trips, running).get(vehicle)?.distance ?? 0;
  const second: UnitId = unit === 'kmh' ? 'ms' : 'kmh';
  return (
    <div data-medium={v.medium}>
      <section className={'stage ' + (over ? 'alert' : '')}>
        <div className="wrap">
          <header className="flex items-baseline justify-between gap-4"><h1>SPEEDOMETER Vol</h1><p id="status" role="status" className="text-right leading-tight">{s.status}</p></header>
          <FlyingPicker value={vehicle} locked={live && s.source !== 'demo'} onChange={choose} />
          <div className="grid items-center gap-6 min-[900px]:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)] min-[900px]:gap-12">
            <div className="dialbox"><Dial {...{ scale, text, unit, tag, vehicle }} value={on ? shown : 0} limit={convert(limit, unit)} trip={s.trip ? distance(s.trip.distance) : ''} second={on && speed != null ? v.pace ? pace(speed, v.pace) : `${fr(convert(speed, second)!, second === 'ms' ? 1 : 0)} ${UNITS[second].label}` : ''} /></div>
            <div>
              <Readouts sample={s.sample} trip={s.trip} total={total} {...{ unit, vehicle }} />
              <div className="mt-5 flex gap-2.5">
                <button id="start" className="primary grow" onClick={() => void (on ? session.stop() : session.start(vehicle, source, baud))}>{live ? 'Arrêter et enregistrer' : on ? 'Arrêter la relecture' : 'Démarrer la mesure'}</button>
                <button id="hud" onClick={() => setHud(true)}>Plein écran</button>
              </div>
              <div className="opts mt-4 grid grid-cols-2 gap-3">
                <label>Source<select id="source" value={source} disabled={on} onChange={(e) => setSource(e.target.value as SourceId)}>
                  <option value="gps" disabled={EMBEDDED}>GPS de l’appareil</option><option value="serial" disabled={EMBEDDED}>Récepteur USB ou Bluetooth</option><option value="demo">Démonstration (simulée)</option>
                </select></label>
                <label>Unité<select id="unit" value={unit} onChange={(e) => { setUnits({ ...units, [vehicle]: e.target.value as UnitId }); setDraft(null); }}>{UNIT_IDS.map((u) => <option key={u} value={u}>{UNITS[u].label}</option>)}</select></label>
                <label>Alerte au-dessus de<input id="limit" type="number" inputMode="decimal" min="0" step="any" placeholder="Aucune" value={limitText} onBlur={() => setDraft(null)}
                  onChange={(e) => { setDraft(e.target.value); const x = parseFloat(e.target.value); setLimits({ ...limits, [vehicle]: x > 0 ? toMs(x, unit) : null }); }} /></label>
                {source === 'serial' && <label>Débit du récepteur<select id="baud" value={baud} disabled={on} onChange={(e) => setBaud(+e.target.value)}>{[4800, 9600, 38400, 115200].map((b) => <option key={b}>{b}</option>)}</select></label>}
                {(s.mode === 'replay' || trips.length > 0) && !live && <label>Vitesse de relecture<select id="rate" value={s.replayRate} onChange={(e) => session.setReplayRate(+e.target.value)}>{[1, 5, 20, 60].map((r) => <option key={r} value={r}>{r} ×</option>)}</select></label>}
              </div>
              {v.note && <p id="modenote" className="msg">{v.note}</p>}
              {(s.message || EMBEDDED) && <p id="msg" role="alert" className="msg">{s.message || PREVIEW}</p>}
            </div>
          </div>
        </div>
      </section>
      <main>
        <Guard name="La carte"><MapPanel s={s} /></Guard>
        <section><div className="head"><h2>Vitesse sur les 5 dernières minutes</h2></div><SpeedChart series={s.series} unit={unit} vehicle={v} limit={limit} /></section>
        <Distances trips={trips} current={running} />
        <History s={{ ...s, trips }} />
        <FactsV3 />
      </main>
      {hud && <Hud text={text} unit={UNITS[unit].label} tag={tag} trip={s.trip ? distance(s.trip.distance) : ''} alert={over} onClose={() => setHud(false)} />}
    </div>
  );
}
