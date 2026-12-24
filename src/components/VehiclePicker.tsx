import { useEffect, useRef, type KeyboardEvent } from 'react';
import type { VehicleId } from '../types';
import { VEHICLE_IDS, VEHICLES } from '../modules/vehicles/vehicles';
import { Shape } from './Shape';

export function VehiclePicker({ value, locked, onChange }: { value: VehicleId; locked: boolean; onChange(v: VehicleId): void }) {
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const b = box.current, el = b?.querySelector<HTMLElement>('[aria-checked=true]');
    if (b && el) b.scrollLeft = el.offsetLeft - b.offsetLeft - (b.clientWidth - el.offsetWidth) / 2;
  }, [value]);
  const key = (e: KeyboardEvent) => {
    const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
    if (!d || locked) return;
    e.preventDefault();
    const next = VEHICLE_IDS[(VEHICLE_IDS.indexOf(value) + d + VEHICLE_IDS.length) % VEHICLE_IDS.length]!;
    onChange(next); box.current?.querySelector<HTMLElement>(`[data-k=${next}]`)?.focus();
  };
  return (
    <div ref={box} className="vehicles my-3.5 flex gap-1 overflow-x-auto" role="radiogroup" aria-label="Véhicule" onKeyDown={key}>
      {VEHICLE_IDS.map((k) => (
        <button key={k} data-k={k} role="radio" aria-checked={k === value} tabIndex={k === value ? 0 : -1} disabled={locked && k !== value} onClick={() => onChange(k)}>
          <Shape id={k} className="h-[22px] w-[50px]" />{VEHICLES[k].name}
        </button>
      ))}
    </div>
  );
}
