import type { Fix } from '../../types';
const finite = (x: number | null) => (x != null && Number.isFinite(x) ? x : null);

/** GPS de l'appareil. Rend la fonction d'arrêt. */
export function watchDevice(onFix: (f: Fix) => void, onError: (code: number) => void, precise = true): () => void {
  if (!isSecureContext) throw Error('Le navigateur refuse le GPS sur cette adresse. Ouvrez l’application en https:// ou depuis http://localhost (voir le README).');
  if (!navigator.geolocation) throw Error('Ce navigateur ne donne pas accès au GPS.');
  const id = navigator.geolocation.watchPosition(({ coords: c, timestamp }) => onFix({
    t: timestamp, lat: c.latitude, lon: c.longitude, acc: c.accuracy, speed: finite(c.speed),
    alt: finite(c.altitude), altAcc: finite(c.altitudeAccuracy), heading: finite(c.heading),
  }), (e) => onError(e.code), { enableHighAccuracy: precise, maximumAge: 0, timeout: 20000 });
  return () => navigator.geolocation.clearWatch(id);
}
