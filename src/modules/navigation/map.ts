import { AttributionControl, Map as MapGL, Marker, NavigationControl, setWorkerUrl, type GeoJSONSource, type StyleSpecification } from 'maplibre-gl';
import workerCode from 'maplibre-gl/dist/maplibre-gl-worker.mjs?raw';
import type { LatLon } from '../../types';
import { move } from '../geolocation/geo';

// Le code de calcul est embarqué : l'application reste utilisable hors ligne et en fichier unique.
let workerSet = false;
function setWorker() {
  if (!workerSet) setWorkerUrl(URL.createObjectURL(new Blob([workerCode], { type: 'text/javascript' })));
  workerSet = true;
}

const lineData = (p: LatLon[]) => ({ type: 'Feature' as const, properties: {}, geometry: { type: 'LineString' as const, coordinates: p.map((q) => [q.lon, q.lat]) } });
const paint = (c: string, w: number, dash?: number[]) => ({ 'line-color': c, 'line-width': w, ...(dash ? { 'line-dasharray': dash } : {}) });
const style = (tiles: boolean): StyleSpecification => ({
  version: 8,
  sources: {
    ...(tiles ? { osm: { type: 'raster' as const, tiles: ['https://tile.openstreetmap.org/{z}/{x}/{y}.png'], tileSize: 256, maxzoom: 19, attribution: '© contributeurs <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>' } } : {}),
    track: { type: 'geojson', data: lineData([]) }, goal: { type: 'geojson', data: lineData([]) }, around: { type: 'geojson', data: lineData([]) },
  },
  layers: [
    ...(tiles ? [{ id: 'osm', type: 'raster' as const, source: 'osm' }] : []),
    { id: 'around', type: 'fill', source: 'around', paint: { 'fill-color': '#e8321e', 'fill-opacity': 0.16 } },
    { id: 'goal', type: 'line', source: 'goal', paint: paint('#16181a', 3, [2, 2]) },
    { id: 'casing', type: 'line', source: 'track', layout: { 'line-cap': 'round', 'line-join': 'round' }, paint: paint('#ffffff', 9) },
    { id: 'track', type: 'line', source: 'track', layout: { 'line-cap': 'round', 'line-join': 'round' }, paint: paint('#e8321e', 5) },
  ],
});
function badge(text: string, cls: string): HTMLElement { const e = document.createElement('div'); e.className = 'pin ' + cls; e.textContent = text; return e; }
const ll = (p: LatLon): [number, number] => [p.lon, p.lat];

/** Carte : position, tracé, départ, arrivée. */
export class TripMap {
  private map: MapGL;
  private ready = false;
  private pins: Record<'start' | 'end' | 'me', { m: Marker; on: boolean }>;
  private data: { track: LatLon[]; goal: LatLon[] } = { track: [], goal: [] };
  private circle: { p: LatLon; acc: number } | null = null;

  constructor(el: HTMLElement, tiles: boolean, on: { pick(p: LatLon): void; drag(): void; tiles(ok: boolean): void }) {
    setWorker(); // peut échouer dans une visionneuse restreinte : l'appelant s'en charge
    this.map = new MapGL({ container: el, style: style(tiles), center: [2.4, 46.6], zoom: 4, attributionControl: false, dragRotate: false, pitchWithRotate: false,
      locale: { 'NavigationControl.ZoomIn': 'Zoom avant', 'NavigationControl.ZoomOut': 'Zoom arrière', 'AttributionControl.ToggleAttribution': 'Sources de la carte' } });
    this.map.touchZoomRotate.disableRotation();
    this.map.addControl(new NavigationControl({ showCompass: false }), 'top-left').addControl(new AttributionControl({ compact: false }));
    this.map.on('style.load', () => { this.ready = true; this.flush(); this.flushCircle(); });
    this.map.on('click', (e) => { const p = e.lngLat.wrap(); on.pick({ lat: p.lat, lon: p.lng }); });
    this.map.on('dragstart', on.drag);
    this.map.on('error', (e) => { if ((e as { sourceId?: string }).sourceId === 'osm') on.tiles(false); });
    this.map.on('data', (e) => { if (e.dataType === 'source' && (e as { sourceId?: string }).sourceId === 'osm' && 'tile' in e && e.tile) on.tiles(true); });
    const pin = (e: HTMLElement, anchor: 'bottom' | 'center') => ({ m: new Marker({ element: e, anchor, offset: anchor === 'bottom' ? [0, -9] : [0, 0] }), on: false });
    this.pins = { start: pin(badge('Départ', ''), 'bottom'), end: pin(badge('Arrivée', 'end'), 'bottom'), me: pin(badge('', 'me'), 'center') };
  }
  private flush() {
    if (!this.ready) return;
    for (const k of ['track', 'goal'] as const) (this.map.getSource(k) as GeoJSONSource).setData(lineData(this.data[k]));
  }
  private flushCircle() {
    if (!this.ready) return;
    const c = this.circle, ring = c ? Array.from({ length: 49 }, (_, i) => ll(move(c.p, i * 7.5, c.acc))) : [];
    (this.map.getSource('around') as GeoJSONSource).setData(c ? { type: 'Feature', properties: {}, geometry: { type: 'Polygon', coordinates: [ring] } } : lineData([]));
  }
  /** Point « vous êtes ici » et cercle d'imprécision. */
  position(p: LatLon | null, acc: number | null, label: string) {
    this.pins.me.m.getElement().dataset.label = label;
    this.pin('me', p);
    this.circle = p && acc ? { p, acc } : null; this.flushCircle();
  }
  draw(track: LatLon[], goal: LatLon[]) { this.data = { track, goal }; this.flush(); }
  pin(k: 'start' | 'end' | 'me', p: LatLon | null) {
    const x = this.pins[k];
    if (p) { x.m.setLngLat(ll(p)); if (!x.on) x.m.addTo(this.map); } else if (x.on) x.m.remove();
    x.on = !!p;
  }
  goTo(p: LatLon, zoom?: number) { if (zoom) this.map.jumpTo({ center: ll(p), zoom }); else this.map.easeTo({ center: ll(p), duration: 400 }); }
  fit(p: LatLon[]) {
    if (!p.length) return;
    const lon = p.map((q) => q.lon), lat = p.map((q) => q.lat), ext = (a: number[], f: (x: number, y: number) => number) => a.reduce((x, y) => f(x, y));
    this.map.fitBounds([[ext(lon, Math.min), ext(lat, Math.min)], [ext(lon, Math.max), ext(lat, Math.max)]], { padding: 60, maxZoom: 16, duration: 0 });
  }
  destroy() { this.map.remove(); }
}
