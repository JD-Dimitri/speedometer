import type { TripData, VehicleId } from '../types';
import { totals } from '../modules/analytics/trip';
import { VEHICLES } from '../modules/vehicles/vehicles';
import { distance } from '../utils/format';
import { Shape } from './Shape';

/** Distance cumulée par mode, trajets réels seulement. */
export function Distances({ trips, current }: { trips: TripData[]; current: TripData | null }) {
  const rows = [...totals(trips, current)].sort((a, b) => b[1].distance - a[1].distance) as [VehicleId, { distance: number; count: number }][];
  const max = rows[0]?.[1].distance || 1, all = rows.reduce((a, [, r]) => a + r.distance, 0);
  return (
    <section id="distances">
      <div className="head"><h2>Distances parcourues</h2>{rows.length > 0 && <b className="text-[28px]">{distance(all)}</b>}</div>
      {rows.length ? <ul>{rows.map(([k, r]) => (
        <li key={k}>
          <Shape id={k} className="h-[22px] w-[50px]" /><b>{VEHICLES[k].name}</b><span className="bar"><i style={{ width: `${(100 * r.distance) / max}%` }} /></span>
          <span className="num"><b>{distance(r.distance)}</b> <span className="dim">{r.count} trajet{r.count > 1 ? 's' : ''}</span></span>
        </li>))}</ul>
        : <p className="dim">Le total de chaque mode s’affichera ici après votre premier trajet réel. Les simulations ne comptent pas.</p>}
    </section>
  );
}
