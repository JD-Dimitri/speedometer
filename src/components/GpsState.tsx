import { useEffect, useState } from 'react';
import type { State } from '../services/session';
import { fr } from '../utils/format';

declare const __VERSION__: string;
const ERRORS: Record<number, string> = { 1: 'accès refusé', 2: 'position indisponible', 3: 'délai dépassé' };
const PERMS: Record<string, string> = { granted: 'accordée', denied: 'refusée', prompt: 'pas encore demandée ou en attente' };

/** Tout ce qu'il faut pour comprendre une panne sur une capture d'écran. Aucune coordonnée affichée. */
export function GpsState({ s }: { s: State }) {
  const [perm, setPerm] = useState('inconnue');
  useEffect(() => { void navigator.permissions?.query({ name: 'geolocation' }).then((p) => setPerm(PERMS[p.state] ?? p.state)).catch(() => {}); }, [s.locating]);
  const rows: [string, string][] = [
    ['Version', __VERSION__], ['Autorisation de position', perm], ['Adresse sécurisée', isSecureContext ? 'oui' : 'non'],
    ['Positions reçues', fr(s.gps.fixes)], ['Précision', s.here?.acc != null ? `± ${fr(s.here.acc)} m` : '–'],
    ['Vitesse fournie par le GPS', s.now ? (s.now.derived ? 'non, calculée d’après les positions' : 'oui') : '–'],
    ['Recherche', s.gps.precise ? 'satellites' : 'réseau'], ['Dernière erreur', s.gps.error ? ERRORS[s.gps.error] ?? String(s.gps.error) : 'aucune'],
  ];
  return <section id="etat"><h2>État du GPS</h2><p className="note">En cas de souci, envoyez une capture de ce tableau.</p><dl>{rows.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl></section>;
}
