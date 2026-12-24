let audio: AudioContext | null = null;
let wake: WakeLockSentinel | null = null;

/** À appeler depuis un geste de l'utilisateur, sinon le navigateur bloque le son. */
export function unlockAudio(): void { try { audio ??= new AudioContext(); void audio.resume(); } catch { /* pas de son */ } }
export function alarm(): void {
  try { navigator.vibrate?.([200, 100, 200]); } catch { /* pas de vibreur */ }
  if (!audio) return;
  for (const d of [0, 0.22]) {
    const o = audio.createOscillator(), g = audio.createGain();
    o.frequency.value = 1250; g.gain.value = 0.18; o.connect(g).connect(audio.destination);
    o.start(audio.currentTime + d); o.stop(audio.currentTime + d + 0.14);
  }
}
export async function keepAwake(on: boolean): Promise<void> {
  try {
    await wake?.release(); wake = null;
    if (on && document.visibilityState === 'visible') wake = await navigator.wakeLock.request('screen');
  } catch { /* non pris en charge */ }
}
/** Vrai dans un aperçu intégré, où le navigateur interdit GPS, téléchargements et cartes externes. */
export const EMBEDDED = (() => { try { return self !== top; } catch { return true; } })();
