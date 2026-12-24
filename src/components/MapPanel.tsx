import { useEffect, useRef, useState } from 'react';
import type { LatLon } from '../types';
import type { Locating, State } from '../services/session';
import { session } from '../hooks/useSession';
import { TripMap } from '../modules/navigation/map';
import { bearing, haversine } from '../modules/geolocation/geo';
import { VEHICLES } from '../modules/vehicles/vehicles';
import { duration } from '../modules/analytics/trip';
import { EMBEDDED } from '../services/device';
import { clock, distance, fr, when } from '../utils/format';

const HELP: Partial<Record<Locating, string>> = {
  wait: 'Recherche de votre position… Si le téléphone demande l’accès à la localisation, acceptez.',
  denied: 'Position refusée. Touchez l’icône à gauche de l’adresse, puis Autorisations, et autorisez la position.',
  file: 'Le navigateur interdit le GPS à cette page, car elle est ouverte comme un fichier. Ouvrez l’application par une adresse https:// pour voir votre position.',
  none: 'Position introuvable. Activez la localisation du téléphone et rapprochez-vous d’une fenêtre.',
};

export function MapPanel({ s }: { s: State }) {
  const el = useRef<HTMLDivElement>(null), map = useRef<TripMap | null>(null), zoomed = useRef(false);
  const [follow, setFollow] = useState(true), [picking, setPicking] = useState(false), [dest, setDest] = useState<LatLon | null>(null);
  const [tilesOk, setTilesOk] = useState(true), [broken, setBroken] = useState(false), pick = useRef(false);
  pick.current = picking;
  useEffect(() => {
    try {
      map.current = new TripMap(el.current!, !EMBEDDED, {
        pick: (p) => { if (pick.current) { setDest(p); setPicking(false); } },
        drag: () => setFollow(false), tiles: setTilesOk,
      });
    } catch { setBroken(true); } // WebGL ou calcul en arrière-plan interdit
    return () => { map.current?.destroy(); map.current = null; };
  }, []);

  const { mode, track, trip } = s, live = mode !== 'idle', first = track[0] ?? null, end = track.at(-1) ?? null, sm = s.sample;
  const here = live ? (sm?.lat != null && sm.lon != null ? { lat: sm.lat, lon: sm.lon } : end) : s.here, acc = live ? sm?.acc ?? null : s.here?.acc ?? null, away = live && dest && here;
  useEffect(() => { zoomed.current = false; if (live) setFollow(true); }, [mode]);
  useEffect(() => {
    const m = map.current; if (!m) return;
    m.draw(track, away ? [here, dest] : []);
    m.pin('start', first); m.position(here, acc, live ? '' : 'Vous êtes ici'); m.pin('end', live || !trip ? dest : end);
    if (here && follow && (live || !trip)) {
      if (zoomed.current) m.goTo(here); else { m.goTo(here, s.vehicle === 'plane' ? 10 : s.vehicle === 'train' || s.vehicle === 'heli' ? 12 : VEHICLES[s.vehicle].slow ? 17 : 15); zoomed.current = true; }
    }
  }, [track, dest, live, follow, here?.lat, here?.lon, acc, trip?.id]);
  useEffect(() => { if (!live && trip) { map.current?.fit(track); setDest(null); } }, [live, trip?.id]);

  const recenter = () => {
    if (follow && here) { setFollow(false); return; }
    zoomed.current = false; setFollow(true);
    if (!live && trip) session.clear();
    if (!live && !s.here && !EMBEDDED) session.locate();
  };
  const help = !here && !(!live && trip) && (!live || s.source === 'gps') ? HELP[s.locating] : undefined;
  const info: string[] = [];
  if (broken) info.push('La carte ne peut pas s’afficher dans ce navigateur. La mesure et l’enregistrement fonctionnent quand même.');
  if (away) {
    const d = haversine(here, dest), v = s.sample?.ground ?? s.sample?.speed ?? 0;
    info.push(`Arrivée à ${distance(d)} en ligne droite, cap ${fr(bearing(here, dest))}°${v > 1 ? `, soit ${clock(d / v)} à la vitesse actuelle.` : '.'}`);
  } else if (!live && trip) info.push(track.length ? `Trajet du ${when(trip.start)} : ${distance(trip.distance)} en ${clock(duration(trip))}.` : 'Ce trajet ne contient aucune position.');
  else if (dest) info.push('Arrivée choisie : la distance s’affichera pendant la mesure.');
  else if (live && here) info.push('Départ et tracé enregistrés. Choisissez une arrivée pour connaître la distance restante.');
  else if (here) info.push(`Vous êtes ici${acc ? `, à ${fr(acc)} m près` : ''}. Démarrez la mesure pour tracer le trajet.`);
  else info.push('Le tracé apparaît dès la première position.');
  if (s.source === 'demo' && (live || trip)) info.push('Parcours fictif, généré par la démonstration.');
  if (EMBEDDED) info.push('Le fond de carte n’est pas disponible dans cet aperçu.');
  else if (!tilesOk) info.push('Fond de carte indisponible (hors ligne ?) : le tracé, lui, reste enregistré et affiché.');
  return (
    <section id="carte">
      <div className="head">
        <h2>Carte du trajet</h2>
        <div className="flex flex-wrap gap-2">
          <button id="follow" aria-pressed={follow} onClick={recenter}>Suivre ma position</button>
          <button id="dest" aria-pressed={picking} onClick={() => (dest && !picking ? setDest(null) : setPicking(!picking))}>{picking ? 'Touchez la carte' : dest ? 'Effacer l’arrivée' : 'Choisir l’arrivée'}</button>
        </div>
      </div>
      {/* MapLibre gère les classes de #map : React ne doit pas y toucher. */}
      <div className={'mapbox ' + (picking ? 'pick' : '')}><div id="map" ref={el} />
        {help && <div id="maphelp" role="status"><p>{help}</p>{s.locating !== 'wait' && s.locating !== 'file' && <button onClick={() => session.locate()}>Réessayer</button>}</div>}
      </div>
      <p id="mapinfo" className="note">{info.join(' ')}</p>
    </section>
  );
}
