import { useState } from 'react';
import { VEHICLES } from '../modules/vehicles/vehicles';
import { Shape } from '../components/Shape';
import { CAR, OTHERS, type RollingId } from './rolling';

/** Voiture par défaut ; la liste des autres véhicules n'apparaît que si on la demande. */
export function RollingPicker({ value, locked, onChange }: { value: RollingId; locked: boolean; onChange(v: RollingId): void }) {
  const [asked, setAsked] = useState(false), other = value !== CAR, open = asked || other;
  return (
    <div className="rolling">
      <div className="kinds" role="group" aria-label="Type de véhicule">
        <button data-k="car" aria-pressed={!other} disabled={locked && other} onClick={() => { setAsked(false); if (other) onChange(CAR); }}><Shape id="car" />Voiture</button>
        <button id="others" aria-expanded={open} aria-pressed={other} disabled={locked && !other} onClick={() => setAsked(!open)}>Autre véhicule roulant</button>
      </div>
      {open && <div className="others" role="group" aria-label="Autre véhicule roulant">
        {OTHERS.map((k) => <button key={k} data-k={k} aria-pressed={k === value} disabled={locked && k !== value} onClick={() => onChange(k)}><Shape id={k} />{VEHICLES[k].name}</button>)}
      </div>}
    </div>
  );
}
