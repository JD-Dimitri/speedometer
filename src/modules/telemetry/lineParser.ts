import type { Fix } from '../../types';

/** Champs d'une trame NMEA 0183 si sa somme de contrôle est juste. */
function nmea(line: string): string[] | null {
  const m = /^\$([^*]+)\*([0-9A-Fa-f]{2})$/.exec(line);
  if (!m) return null;
  let c = 0;
  for (const ch of m[1]!) c ^= ch.charCodeAt(0);
  return c === parseInt(m[2]!, 16) ? m[1]!.split(',') : null;
}
const num = (s: string | undefined) => (!s || !Number.isFinite(+s) ? null : +s);
function coord(s: string | undefined, hemi: string | undefined): number | null {
  const x = num(s);
  if (x == null) return null;
  const d = Math.floor(x / 100), v = d + (x - d * 100) / 60;
  return hemi === 'S' || hemi === 'W' ? -v : v;
}
const real = (x: unknown) => (typeof x === 'number' && Number.isFinite(x) ? x : null);

/** Lit un flux texte : trames NMEA d'un récepteur GPS, ou télémétrie JSON {"v":…,"alt":…,"vz":…,"lat":…,"lon":…}. */
export class LineParser {
  valid = 0; bad = 0; noFix = false;
  private buf = '';
  private gga: { alt: number | null; sats: number | null; hdop: number | null; at: number } | null = null;

  feed(chunk: string, now = Date.now()): Fix[] {
    const lines = (this.buf + chunk).split(/\r\n|\n|\r/);
    this.buf = lines.pop()!.slice(-512);
    return lines.map((l) => this.line(l.trim(), now)).filter((f) => f != null);
  }
  line(l: string, now = Date.now()): Fix | null {
    if (!l) return null;
    if (l[0] === '{') return this.json(l, now);
    const f = nmea(l);
    if (!f) { this.bad++; return null; }
    this.valid++;
    const type = f[0]!.slice(-3);
    if (type === 'GGA') { this.gga = num(f[6]) ? { alt: num(f[9]), sats: num(f[7]), hdop: num(f[8]), at: now } : null; return null; }
    if (type !== 'RMC') return null;
    this.noFix = f[2] !== 'A';
    if (this.noFix) return null;
    const h = f[1] ?? '', d = f[9] ?? '', knots = num(f[7]), n = (s: string, i: number) => +s.slice(i, i + 2);
    const t = /^\d{6}/.test(h) && /^\d{6}$/.test(d) ? Date.UTC(2000 + n(d, 4), n(d, 2) - 1, n(d, 0), n(h, 0), n(h, 2)) + Math.round(+h.slice(4) * 1000) : now;
    const g = this.gga && now - this.gga.at < 3000 ? this.gga : null;
    return { t, lat: coord(f[3], f[4]), lon: coord(f[5], f[6]), speed: knots == null ? null : (knots * 1852) / 3600, heading: num(f[8]),
      alt: g?.alt ?? null, sats: g?.sats ?? null, acc: g?.hdop ? g.hdop * 3 : null };
  }
  private json(l: string, now: number): Fix | null {
    try {
      const o = JSON.parse(l) as Record<string, unknown>, v = real(o.v);
      if (v == null || v < 0) { this.bad++; return null; }
      this.valid++;
      return { t: now, total: v, alt: real(o.alt), vz: real(o.vz), lat: real(o.lat), lon: real(o.lon), heading: real(o.cap) };
    } catch { this.bad++; return null; }
  }
}
