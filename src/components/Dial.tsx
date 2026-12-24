import { useEffect, useMemo, useRef } from 'react';
import type { UnitId, VehicleId } from '../types';
import { UNITS } from '../modules/speedometer/units';
import type { Scale } from '../modules/speedometer/scale';
import { Shape } from './Shape';

const A0 = -135, SWEEP = 270;
const pol = (a: number, r: number): [number, number] => [200 + r * Math.sin((a * Math.PI) / 180), 200 - r * Math.cos((a * Math.PI) / 180)];
const angle = (x: number, s: Scale) => A0 + SWEEP * Math.min(1.01, Math.max(0, x / s.top));

interface Props { scale: Scale; value: number | null; text: string; unit: UnitId; second: string; trip: string; tag: string; limit: number | null; vehicle: VehicleId }

export function Dial({ scale, value, text, unit, second, trip, tag, limit, vehicle }: Props) {
  const needle = useRef<SVGGElement>(null), shown = useRef(0);
  // L'aiguille glisse vers la valeur entre deux mesures ; le chiffre, lui, change tout de suite.
  useEffect(() => {
    const calm = matchMedia('(prefers-reduced-motion: reduce)').matches, target = value ?? 0;
    let raf = 0;
    const step = () => {
      shown.current += (target - shown.current) * (calm ? 1 : 0.16);
      if (Math.abs(target - shown.current) < scale.top / 2000) shown.current = target;
      needle.current?.setAttribute('transform', `rotate(${angle(shown.current, scale)} 200 200)`);
      if (shown.current !== target) raf = requestAnimationFrame(step);
    };
    step();
    return () => cancelAnimationFrame(raf);
  }, [value, scale]);
  const ticks = useMemo(() => Array.from({ length: scale.n * 5 + 1 }, (_, i) => {
    const a = A0 + (SWEEP * i) / (scale.n * 5), major = i % 5 === 0, [x1, y1] = pol(a, 184), [x2, y2] = pol(a, major ? 164 : 174), [x, y] = pol(a, 141);
    return <g key={i}><line className={major ? 'major' : ''} {...{ x1, y1, x2, y2 }} />{major && <text x={x} y={y}>{+((i / 5) * scale.step).toFixed(2)}</text>}</g>;
  }), [scale]);
  const from = limit != null && limit < scale.top ? pol(angle(limit, scale), 187) : null, to = pol(A0 + SWEEP, 187);
  return (
    <svg id="dial" viewBox="0 0 400 400" role="img" aria-label={`${text} ${UNITS[unit].label}${tag ? ', ' + tag.toLowerCase() : ''}`}>
      <circle className="rim" cx="200" cy="200" r="198" /><circle className="face" cx="200" cy="200" r="190" />
      <g className="ticks">{ticks}</g>
      {from && <path className="over" d={`M${from}A187 187 0 ${SWEEP + A0 - angle(limit!, scale) > 180 ? 1 : 0} 1 ${to}`} />}
      <Shape id={vehicle} x="154" y="86" width="92" height="40" className="shape" />
      <text id="big" className="big" x="200" y="238" style={text.length > 4 ? { fontSize: 88 } : undefined}>{text}</text>
      <text className="unit" x="200" y="276">{UNITS[unit].label}</text>
      <text className="second" x="200" y="306">{second}</text>
      <text id="trip" className="trip" x="200" y="341">{trip}</text>
      <text id="tag" className="tag" x="200" y="370">{tag}</text>
      <g ref={needle} className="needle"><path d="M189 51 L200 12 L211 51 Z" /></g>
    </svg>
  );
}
