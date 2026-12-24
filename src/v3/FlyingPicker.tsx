import { useRef, type KeyboardEvent } from 'react';
import { VEHICLES } from '../modules/vehicles/vehicles';
import { Shape } from '../components/Shape';
import { FLYING, type FlyingId } from './flying';

export function FlyingPicker({ value, locked, onChange }: { value: FlyingId; locked: boolean; onChange(v: FlyingId): void }) {
  const box = useRef<HTMLDivElement>(null);
  const key = (e: KeyboardEvent) => {
    const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
    if (!d || locked) return;
    e.preventDefault();
    const k = FLYING[(FLYING.indexOf(value) + d + FLYING.length) % FLYING.length]!;
    onChange(k); requestAnimationFrame(() => box.current?.querySelector<HTMLElement>(`[data-k=${k}]`)?.focus());
  };
  return (
    <div ref={box} id="vehicles" className="vehicles my-3.5" role="radiogroup" aria-label="Appareil volant" onKeyDown={key}>
      {FLYING.map((k) => (
        <button key={k} data-k={k} role="radio" aria-checked={k === value} tabIndex={k === value ? 0 : -1} disabled={locked && k !== value} onClick={() => onChange(k)}>
          <Shape id={k} className="h-[22px] w-[50px]" />{VEHICLES[k].name}
        </button>
      ))}
    </div>
  );
}
