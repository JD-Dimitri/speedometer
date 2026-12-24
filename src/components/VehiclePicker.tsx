import { useEffect, useRef, useState, type KeyboardEvent } from 'react';
import type { VehicleId } from '../types';
import { GROUPS, VEHICLES } from '../modules/vehicles/vehicles';
import { Shape } from './Shape';

const tabOf = (v: VehicleId) => GROUPS.findIndex((g) => g.ids.includes(v));

export function VehiclePicker({ value, locked, onChange }: { value: VehicleId; locked: boolean; onChange(v: VehicleId): void }) {
  const box = useRef<HTMLDivElement>(null), [tab, setTab] = useState(() => tabOf(value)), group = GROUPS[tab]!;
  useEffect(() => { if (!GROUPS[tab]!.ids.includes(value)) setTab(tabOf(value)); }, [value]);
  const arrow = (e: KeyboardEvent, n: number, i: number) => {
    const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
    if (!d) return null;
    e.preventDefault(); return (i + d + n) % n;
  };
  const focus = (sel: string) => requestAnimationFrame(() => box.current?.querySelector<HTMLElement>(sel)?.focus());
  return (
    <div ref={box} className="my-3.5">
      <div className="tabs" role="tablist" aria-label="Catégorie" onKeyDown={(e) => { const i = arrow(e, GROUPS.length, tab); if (i != null) { setTab(i); focus(`#tab-${GROUPS[i]!.id}`); } }}>
        {GROUPS.map((g, i) => <button key={g.id} id={'tab-' + g.id} role="tab" aria-selected={i === tab} aria-controls="vehicles" tabIndex={i === tab ? 0 : -1} onClick={() => setTab(i)}>{g.name}</button>)}
      </div>
      <div id="vehicles" className="vehicles" role="radiogroup" aria-label={group.name}
        onKeyDown={(e) => { const i = locked ? null : arrow(e, group.ids.length, Math.max(0, group.ids.indexOf(value))); if (i != null) { onChange(group.ids[i]!); focus(`[data-k=${group.ids[i]}]`); } }}>
        {group.ids.map((k, i) => (
          <button key={k} data-k={k} role="radio" aria-checked={k === value} tabIndex={k === value || (!i && !group.ids.includes(value)) ? 0 : -1} disabled={locked && k !== value} onClick={() => onChange(k)}>
            <Shape id={k} className="h-[22px] w-[50px]" />{VEHICLES[k].name}
          </button>
        ))}
      </div>
    </div>
  );
}
