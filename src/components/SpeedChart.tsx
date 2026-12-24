import { useEffect, useRef, useState } from 'react';
import type { UnitId, Vehicle } from '../types';
import type { State } from '../services/session';
import { convert } from '../modules/speedometer/units';
import { scaleFor } from '../modules/speedometer/scale';
import { clock, fr, speedText } from '../utils/format';

const H = 190, L = 52, R = 12, T = 12, B = 26, SPAN = 300000;
export function SpeedChart({ series, unit, vehicle, limit }: { series: State['series']; unit: UnitId; vehicle: Vehicle; limit: number | null }) {
  const box = useRef<HTMLDivElement>(null), [W, setW] = useState(600), [mouse, setMouse] = useState<number | null>(null);
  useEffect(() => {
    const ro = new ResizeObserver(([e]) => setW(e!.contentRect.width));
    ro.observe(box.current!); return () => ro.disconnect();
  }, []);
  const now = series.at(-1)?.t ?? 0, pts = series.map((p) => ({ ...p, c: convert(p.v, unit, p.alt) }));
  const top = scaleFor(Math.max(convert(vehicle.max, unit) ?? 0, 0) / 8 || 0.5).top, high = pts.reduce((a, p) => Math.max(a, p.c ?? 0), 0);
  const max = high > top ? scaleFor(high).top : top, X = (t: number) => L + ((t - now + SPAN) / SPAN) * (W - L - R), Y = (c: number) => T + (1 - c / max) * (H - T - B);
  const runs: { x: number; y: number }[][] = [[]];
  pts.forEach((p, i) => {
    if (p.c == null || (i && p.t - pts[i - 1]!.t > 10000)) runs.push([]);
    if (p.c != null) runs.at(-1)!.push({ x: X(p.t), y: Y(p.c) });
  });
  const known = pts.filter((p) => p.c != null);
  const hit = mouse == null || !known.length ? null : known.reduce((a, p) => (Math.abs(X(p.t) - mouse) < Math.abs(X(a.t) - mouse) ? p : a));
  const lim = convert(limit, unit), marks = W < 480 ? [4, 2, 0] : [5, 4, 3, 2, 1, 0];
  const at = (e: { clientX: number }) => setMouse(e.clientX - box.current!.getBoundingClientRect().left);
  return (
    <div ref={box} className="relative" onPointerMove={at} onPointerDown={at} onPointerLeave={() => setMouse(null)}>
      <svg id="chart" className="block w-full" height={H} role="img" aria-label="Courbe de vitesse des cinq dernières minutes">
        {[0, 0.5, 1].map((f) => <g key={f}><line className="grid-line" x1={L} x2={W - R} y1={Y(max * f)} y2={Y(max * f)} /><text x={L - 8} y={Y(max * f) + 5} textAnchor="end">{fr(max * f, (max * f) % 1 ? 1 : 0)}</text></g>)}
        {marks.map((m) => <text key={m} x={X(now - m * 60000)} y={H - 5} textAnchor={m === 5 ? 'start' : m ? 'middle' : 'end'}>{m ? `−${m} min` : 'maintenant'}</text>)}
        {runs.filter((r) => r.length > 1).map((r, i) => {
          const d = r.map((p) => `${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join('L');
          return <g key={i}><path className="area" d={`M${r[0]!.x} ${Y(0)}L${d}L${r.at(-1)!.x} ${Y(0)}Z`} /><path className="curve" d={'M' + d} /></g>;
        })}
        {lim != null && lim <= max && <><line className="limit" x1={L} x2={W - R} y1={Y(lim)} y2={Y(lim)} /><text x={L + 6} y={Y(lim) - 5}>alerte</text></>}
        {hit && <><line className="cross" x1={X(hit.t)} x2={X(hit.t)} y1={T} y2={H - B} /><circle cx={X(hit.t)} cy={Y(hit.c!)} r="5" /></>}
      </svg>
      {hit && <div className="tip" style={{ left: Math.max(0, Math.min(W - 210, X(hit.t) - 105)) }}>{speedText(hit.v, unit, vehicle, hit.alt)}, il y a {clock((now - hit.t) / 1000)}</div>}
      {!series.length && <p className="absolute inset-x-14 top-14 m-0 text-center">La courbe se dessine pendant la mesure.</p>}
    </div>
  );
}
