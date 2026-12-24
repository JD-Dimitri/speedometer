import { convert, UNITS } from '../modules/speedometer/units';
import { scaleFor, type Scale } from '../modules/speedometer/scale';
import { VEHICLES } from '../modules/vehicles/vehicles';
import { SHAPES } from '../components/shapes';
import { distance, fr } from '../utils/format';
import { flyingFrom } from './flying';

/** Mesure envoyée par un simulateur, comme dans la V2 mais avec les grandeurs du vol. Unités SI ; null ou absent : inconnu, un tiret s'affiche. */
export interface MesureVol {
  /** Secondes de simulation ; figées pendant une pause. */ t: number;
  /** Vitesse indiquée ou conventionnelle, m/s. */ indiquee?: number | null;
  /** Vitesse par rapport au sol, m/s. Pour une fusée : la vitesse totale. */ sol?: number | null;
  mach?: number | null;
  /** m */ altitude?: number | null;
  /** m/s, positive en montée. */ verticale?: number | null;
  /** Degrés, 0 = nord. */ cap?: number | null;
  /** Vitesse indiquée à ne pas dépasser (VMO, VNE), m/s. */ limite?: number | null;
  /** MMO. */ limiteMach?: number | null;
  /** Survitesse décidée par le simulateur ; sinon déduite des limites. */ survitesse?: boolean;
  /** Vrai quand la simulation est en pause : les valeurs restent affichées. */ pause?: boolean;
}
export type Cadran = 'indiquee' | 'sol' | 'mach';
export interface Options { appareil?: string; nom?: string; cadran?: Cadran; surCadran?(c: Cadran): void }
/** Unités SI. */
export interface Bilan { duree: number; distance: number; vitesseMax: number }
export interface Compteur {
  mesurer(m: MesureVol): void;
  /** Nouveau vol : maximum et distance à zéro, et changement d'appareil si besoin. */ recommencer(o?: Pick<Options, 'appareil' | 'nom'>): void;
  bilan(): Bilan; demonter(): void;
}

const CSS = `.sv{box-sizing:border-box;width:100%;color:#f1f2f2;font:500 14px/1.35 "Barlow Semi Condensed",Inter,Arial,sans-serif;container-type:inline-size}
.sv *{box-sizing:border-box}.sv svg{display:block;width:100%;height:auto}
.sv-face{fill:#111314;stroke:#3a3e41;stroke-width:4}.sv-tick{stroke:#f1f2f2;stroke-width:2}.sv-major{stroke-width:5}
.sv text{fill:#f1f2f2;text-anchor:middle;font-weight:700}.sv-num{font-size:20px;dominant-baseline:central}
.sv-big{font-size:104px;font-variant-numeric:tabular-nums}.sv-unit{font-size:28px}.sv-second{font-size:22px;fill:#aeb3b6!important}
.sv-needle{fill:#ff4a36;transform-origin:200px 200px;transition:transform .25s linear}.sv-over{fill:none;stroke:#ff4a36;stroke-width:9}
.sv-alert .sv-face{fill:#a81c0d;stroke:#fff}.sv-shape{color:#aeb3b6}
.sv-choice{display:flex;gap:4px;margin:6px 0}
.sv .sv-choice button{all:unset;box-sizing:border-box;flex:1;min-height:44px;display:grid;place-items:center;text-align:center;border:1px solid #6d7478;border-radius:6px;font-weight:700;cursor:pointer;color:#f1f2f2;font-size:14px}
.sv .sv-choice button[aria-pressed=true]{background:#f1f2f2;color:#111314}.sv .sv-choice button:disabled{opacity:.4;cursor:default}
.sv .sv-choice button:focus-visible{outline:3px solid #46c8d8;outline-offset:2px}
.sv dl{display:grid;grid-template-columns:1fr 1fr;gap:4px 12px;margin:0}.sv dt{color:#aeb3b6;font-size:13px}.sv dd{margin:0;font-weight:700;font-size:16px;font-variant-numeric:tabular-nums;white-space:nowrap}
.sv-tag{margin:6px 0 0;color:#ffb3a8;font-weight:700;font-size:13px}
@media (prefers-reduced-motion:reduce){.sv-needle{transition:none}}`;
const CADRANS: [Cadran, string][] = [['indiquee', 'Indiquée'], ['sol', 'Sol'], ['mach', 'Mach']];
const ROWS = [['ias', 'Vitesse indiquée'], ['gs', 'Vitesse sol'], ['alt', 'Altitude'], ['vz', 'Vitesse verticale'], ['mach', 'Mach'], ['hdg', 'Cap'], ['max', 'Vitesse sol max'], ['dist', 'Distance']] as const;
const A0 = -135, SWEEP = 270, MAX_GAP = 60, LOST = 3000; // MAX_GAP en s de temps simulé : au-delà, c'est un saut d'étape, pas un déplacement
const pol = (a: number, r: number) => [200 + r * Math.sin((a * Math.PI) / 180), 200 - r * Math.cos((a * Math.PI) / 180)].map((x) => x.toFixed(1));
const angle = (x: number, s: Scale) => A0 + SWEEP * Math.min(1.01, Math.max(0, x / s.top));

function face(s: Scale, limit: number | null): string {
  let out = '';
  for (let i = 0; i <= s.n * 5; i++) {
    const a = A0 + (SWEEP * i) / (s.n * 5), major = i % 5 === 0, [x1, y1] = pol(a, 184), [x2, y2] = pol(a, major ? 164 : 174), [x, y] = pol(a, 138);
    out += `<line class="sv-tick${major ? ' sv-major' : ''}" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}"/>`;
    if (major) out += `<text class="sv-num" x="${x}" y="${y}">${String(+((i / 5) * s.step).toFixed(2)).replace('.', ',')}</text>`;
  }
  if (limit != null && limit < s.top) {
    const a = angle(limit, s), far = A0 + SWEEP;
    out += `<path class="sv-over" d="M${pol(a, 187)}A187 187 0 ${far - a > 180 ? 1 : 0} 1 ${pol(far, 187)}"/>`;
  }
  return out;
}

export function monter(host: HTMLElement, options: Options = {}): Compteur {
  let craft = flyingFrom(options.appareil), name = options.nom, wanted: Cadran = options.cadran ?? 'indiquee';
  let last: MesureVol | null = null, seen = 0, lost = false, max = 0, dist = 0, time = 0, drawn = '', held = { key: '', top: 0 };
  const root = document.createElement('div');
  root.className = 'sv';
  root.innerHTML = `<style>${CSS}</style><svg viewBox="0 0 400 400" role="img"><circle class="sv-face" cx="200" cy="200" r="194"/><g data-e="face"></g>
<svg x="162" y="88" width="76" height="34" viewBox="0 0 64 28" fill="currentColor" class="sv-shape" data-e="shape"></svg>
<text class="sv-big" x="200" y="236" data-e="big">–</text><text class="sv-unit" x="200" y="274" data-e="unit"></text><text class="sv-second" x="200" y="306" data-e="second"></text>
<path class="sv-needle" data-e="needle" d="M189 51 L200 12 L211 51 Z"/></svg>
<div class="sv-choice" role="group" aria-label="Vitesse affichée au cadran">${CADRANS.map(([k, n]) => `<button type="button" data-p="${k}">${n}</button>`).join('')}</div>
<dl>${ROWS.map(([k, n]) => `<div><dt>${n}</dt><dd data-e="${k}">–</dd></div>`).join('')}</dl><p class="sv-tag">Valeurs simulées</p>`;
  host.append(root);
  const el = Object.fromEntries([...root.querySelectorAll<HTMLElement>('[data-e]')].map((e) => [e.dataset.e!, e])) as Record<string, HTMLElement>;
  const svg = root.querySelector('svg')!, buttons = [...root.querySelectorAll<HTMLButtonElement>('[data-p]')];
  // Écrire seulement ce qui change : un simulateur traduit ou observe souvent sa page.
  const put = (k: string, v: string) => { if (el[k]!.textContent !== v) el[k]!.textContent = v; };
  const known = (x: number | null | undefined) => (x != null && Number.isFinite(x) ? x : null);

  function show() {
    const m = lost ? null : last, v = VEHICLES[craft], unit = v.unit, label = UNITS[unit].label, aero = craft === 'plane' || craft === 'heli';
    const val = (k: Cadran) => { const x = known(m?.[k]); return x == null ? null : Math.max(0, x); };
    const has = (k: Cadran) => val(k) != null, main = has(wanted) ? wanted : has('indiquee') ? 'indiquee' : 'sol';
    const speed = (x: number | null) => (x == null ? '–' : `${fr(convert(x, unit)!)} ${label}`);
    const raw = val(main), x = main === 'mach' ? raw : convert(raw, unit), top = known(m?.limite), topMach = known(m?.limiteMach);
    const lim = main === 'mach' ? topMach : main === 'indiquee' ? convert(top, unit) : null;
    const over = !!m && (m.survitesse ?? ((top != null && (val('indiquee') ?? 0) > top) || (topMach != null && (val('mach') ?? 0) > topMach)));
    // L'échelle grandit avec la vitesse, sans osciller ; elle repart de sa base pour un autre vol ou un autre choix.
    if (m || !drawn) {
      const key = `${craft}|${main}`, base = lim != null ? lim * 1.1 : main === 'mach' ? 0.9 : convert(v.max, unit)!;
      if (held.key !== key) held = { key, top: 0 };
      held.top = Math.max(held.top, scaleFor(Math.max(base, (x ?? 0) * 1.02)).top);
      const sig = `${held.top}|${lim == null ? '' : lim.toFixed(main === 'mach' ? 3 : 0)}`;
      if (sig !== drawn) { drawn = sig; el.face!.innerHTML = face(scaleFor(held.top), lim); }
    }
    if (el.shape!.dataset.k !== craft) { el.shape!.dataset.k = craft; el.shape!.innerHTML = SHAPES[craft]; }
    const text = x == null ? '–' : fr(x, main === 'mach' ? 2 : 0), unitText = main === 'mach' ? 'Mach' : label;
    put('big', text); put('unit', unitText);
    put('second', x == null ? '' : main === 'mach' ? speed(val('sol')) + ' sol' : unit === 'kmh' ? fr(raw!, 1) + ' m/s' : fr(raw! * 3.6) + ' km/h');
    el.needle!.style.transform = `rotate(${angle(x ?? 0, scaleFor(held.top)).toFixed(2)}deg)`;
    root.classList.toggle('sv-alert', over);
    svg.setAttribute('aria-label', `${name ?? v.name} : ${text} ${unitText}${over ? ', survitesse' : ''}`);
    const sign = (n: number, d = 0) => (n > 0 ? '+' : '') + fr(n || 0, d), alt = known(m?.altitude), vz = known(m?.verticale), hdg = known(m?.cap);
    put('ias', speed(val('indiquee'))); put('gs', speed(val('sol')));
    put('mach', has('mach') ? fr(val('mach')!, 2) : '–');
    put('alt', alt == null ? '–' : aero ? fr(Math.round(alt / 0.3048)) + ' ft' : fr(alt) + ' m');
    put('vz', vz == null ? '–' : aero ? sign(Math.round((vz * 60) / 0.3048 / 10) * 10) + ' ft/min' : sign(Math.round(vz * 10) / 10, 1) + ' m/s');
    put('hdg', hdg == null ? '–' : String(((Math.round(hdg) % 360) + 360) % 360 || 360).padStart(3, '0') + '°');
    put('max', last ? speed(max) : '–'); put('dist', !last ? '–' : aero ? fr(dist / 1852, 1) + ' NM' : distance(dist));
    for (const b of buttons) { const p = b.dataset.p as Cadran; b.setAttribute('aria-pressed', String(p === main)); b.disabled = !!m && !has(p); }
  }
  const click = (e: Event) => {
    const p = (e.target as HTMLElement).closest<HTMLElement>('[data-p]')?.dataset.p as Cadran | undefined;
    if (p) { wanted = p; options.surCadran?.(p); show(); }
  };
  root.addEventListener('click', click);
  // Sans mesure pendant 3 s, un tiret remplace la vitesse, sauf en pause : même règle que la V2.
  const clock = setInterval(() => { if (last && !last.pause && !lost && performance.now() - seen > LOST) { lost = true; show(); } }, 500);
  show();
  return {
    mesurer(m) {
      if (!Number.isFinite(m.t)) return;
      const p = last, dt = p ? m.t - p.t : 0, sol = known(m.sol), avant = known(p?.sol);
      if (p && !m.pause && dt > 0 && dt <= MAX_GAP) { time += dt; if (avant != null && sol != null) dist += ((Math.max(0, avant) + Math.max(0, sol)) / 2) * dt; }
      max = Math.max(max, sol ?? 0); last = { ...m }; lost = false; seen = performance.now();
      show();
    },
    recommencer(o = {}) {
      if (o.appareil != null) craft = flyingFrom(o.appareil);
      if ('nom' in o) name = o.nom;
      last = null; lost = false; max = 0; dist = 0; time = 0; held = { key: '', top: 0 }; drawn = '';
      show();
    },
    bilan: () => ({ duree: time, distance: dist, vitesseMax: max }),
    demonter() { clearInterval(clock); root.removeEventListener('click', click); root.remove(); },
  };
}
