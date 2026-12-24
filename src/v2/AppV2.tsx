import { useEffect, useState } from 'react';
import type { SourceId, UnitId } from '../types';
import { session, useSession } from '../hooks/useSession';
import { useSetting } from '../hooks/useSetting';
import { VEHICLES } from '../modules/vehicles/vehicles';
import { convert, toMs, UNITS } from '../modules/speedometer/units';
import { alarm, EMBEDDED } from '../services/device';
import { totals } from '../modules/analytics/trip';
import { decimals, distance, fr } from '../utils/format';
import { Dial } from '../components/Dial';
import { Readouts } from '../components/Readouts';
import { MapPanel } from '../components/MapPanel';
import { SpeedChart } from '../components/SpeedChart';
import { History } from '../components/History';
import { Distances } from '../components/Distances';
import { Guard } from '../components/Guard';
import { Hud } from '../components/Hud';
import { FactsV2 } from './FactsV2';
import { RollingPicker } from './RollingPicker';
import { isRolling, QUICK_LIMITS, ROLLING_UNITS, type RollingId } from './rolling';
import { useScale } from './useScale';

const PREVIEW = 'Aperçu avec des valeurs simulées : cette page n’a pas accès au GPS. La mesure réelle se fait dans l’application ouverte par une adresse https://.';

export function AppV2() {
  const s = useSession(), live = s.mode === 'live', on = s.mode !== 'idle';
  const [saved, setVehicle] = useSetting<RollingId>('v2.vehicle', 'car');
  const [savedUnit, setUnit] = useSetting<UnitId>('v2.unit', 'kmh');
  const [limits, setLimits] = useSetting<Partial<Record<RollingId, number | null>>>('v2.limits', {});
  const [source, setSource] = useState<SourceId>(EMBEDDED ? 'demo' : 'gps'), [baud, setBaud] = useState(9600), [hud, setHud] = useState(false);
  const vehicle: RollingId = on && isRolling(s.vehicle) ? s.vehicle : isRolling(saved) ? saved : 'car', v = VEHICLES[vehicle];
  const unit = ROLLING_UNITS.includes(savedUnit) ? savedUnit : 'kmh', limit = limits[vehicle] ?? null;
  const speed = on ? s.sample?.speed ?? null : null, shown = convert(speed, unit);
  const text = !on ? '0' : shown == null ? '–' : fr(shown, decimals(unit, v));
  const tag = !on ? '' : s.mode === 'replay' ? 'RELECTURE' : s.source === 'demo' ? 'SIMULATION' : '';
  const over = live && speed != null && limit != null && speed > limit;
  const scale = useScale(vehicle + unit + s.mode, convert(v.max, unit)!, convert(on ? s.trip?.max ?? 0 : 0, unit)!);

  useEffect(() => { if (over) alarm(); }, [over]);
  useEffect(() => { if (EMBEDDED) void session.start(vehicle, 'demo'); }, []);

  const choose = (k: RollingId) => { setVehicle(k); if (s.mode === 'replay') void session.stop().then(() => session.clear()); else if (live) void session.start(k, 'demo'); else session.clear(); };
  // La saisie de l'alerte garde le texte tapé ; la valeur est stockée en m/s.
  const [draft, setDraft] = useState<string | null>(null);
  const alertAt = (ms: number | null) => setLimits({ ...limits, [vehicle]: ms });
  const limitText = draft ?? (limit == null ? '' : String(+convert(limit, unit)!.toFixed(1)));
  const near = (k: number) => limit != null && Math.abs(limit * 3.6 - k) < 0.05;
  // La V1, ouverte à la même adresse, partage le stockage : ses trajets en bateau ou en avion ne sont pas montrés ici.
  const trips = s.trips.filter((t) => isRolling(t.vehicle)), running = live ? s.trip : null, trip = s.trip ? distance(s.trip.distance) : '';
  return (
    <div data-medium="road">
      <section className={'stage ' + (over ? 'alert' : '')}>
        <div className="wrap">
          <header className="flex items-baseline justify-between gap-4"><h1>SPEEDOMETER Auto</h1><p id="status" role="status" className="text-right leading-tight">{s.status}</p></header>
          <RollingPicker value={vehicle} locked={live && s.source !== 'demo'} onChange={choose} />
          <div className="grid items-center gap-6 min-[900px]:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)] min-[900px]:gap-12">
            <div className="dialbox"><Dial {...{ scale, text, unit, tag, vehicle }} value={on ? shown : 0} trip={trip} limit={convert(limit, unit)} second={limit == null ? '' : `Alerte à ${limitText.replace('.', ',')}`} /></div>
            <div>
              <Readouts sample={s.sample} trip={s.trip} total={totals(trips, running).get(vehicle)?.distance ?? 0} {...{ unit, vehicle }} />
              <div className="mt-5 flex gap-2.5">
                <button id="start" className="primary grow" onClick={() => void (on ? session.stop() : session.start(vehicle, source, baud))}>{live ? 'Arrêter et enregistrer' : on ? 'Arrêter la relecture' : 'Démarrer la mesure'}</button>
                <button id="hud" onClick={() => setHud(true)}>Plein écran</button>
              </div>
              <div className="quick" role="group" aria-label="Alerte de vitesse en km/h">
                <span>Alerte, km/h</span>
                {QUICK_LIMITS.map((k) => <button key={k} data-limit={k} aria-pressed={near(k)} onClick={() => { setDraft(null); alertAt(near(k) ? null : k / 3.6); }}>{k}</button>)}
              </div>
              <div className="opts mt-4 grid grid-cols-2 gap-3">
                <label>Source<select id="source" value={source} disabled={on} onChange={(e) => setSource(e.target.value as SourceId)}>
                  <option value="gps" disabled={EMBEDDED}>GPS de l’appareil</option><option value="serial" disabled={EMBEDDED}>Récepteur USB ou Bluetooth</option><option value="demo">Démonstration (simulée)</option>
                </select></label>
                <label>Unité<select id="unit" value={unit} onChange={(e) => { setUnit(e.target.value as UnitId); setDraft(null); }}>{ROLLING_UNITS.map((u) => <option key={u} value={u}>{UNITS[u].label}</option>)}</select></label>
                <label>Autre alerte ({UNITS[unit].label})<input id="limit" type="number" inputMode="decimal" min="0" step="any" placeholder="Aucune" value={limitText} onBlur={() => setDraft(null)}
                  onChange={(e) => { setDraft(e.target.value); const x = parseFloat(e.target.value); alertAt(x > 0 ? toMs(x, unit) : null); }} /></label>
                {source === 'serial' && <label>Débit du récepteur<select id="baud" value={baud} disabled={on} onChange={(e) => setBaud(+e.target.value)}>{[4800, 9600, 38400, 115200].map((b) => <option key={b}>{b}</option>)}</select></label>}
                {(s.mode === 'replay' || s.trips.length > 0) && !live && <label>Vitesse de relecture<select id="rate" value={s.replayRate} onChange={(e) => session.setReplayRate(+e.target.value)}>{[1, 5, 20, 60].map((r) => <option key={r} value={r}>{r} ×</option>)}</select></label>}
              </div>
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
        <FactsV2 />
      </main>
      {hud && <Hud text={text} unit={UNITS[unit].label} tag={tag} trip={trip} alert={over} onClose={() => setHud(false)} />}
    </div>
  );
}
