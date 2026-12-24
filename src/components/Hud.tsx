import { useEffect, useRef } from 'react';
import { useSetting } from '../hooks/useSetting';
import { EMBEDDED } from '../services/device';

export function Hud({ text, unit, tag, trip, alert, onClose }: { text: string; unit: string; tag: string; trip: string; alert: boolean; onClose(): void }) {
  const [flip, setFlip] = useSetting('mirror', false), close = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (!EMBEDDED) void document.documentElement.requestFullscreen?.().catch(() => {});
    close.current?.focus();
    const key = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    addEventListener('keydown', key);
    return () => { removeEventListener('keydown', key); if (document.fullscreenElement) void document.exitFullscreen(); };
  }, []);
  return (
    <div id="hudview" role="dialog" aria-label="Plein écran" className={alert ? 'alert' : ''}>
      <div className="flex gap-2"><button aria-pressed={flip} onClick={() => setFlip(!flip)}>Miroir pare-brise</button><button ref={close} onClick={onClose}>Fermer</button></div>
      <div className="hudin" style={flip ? { transform: 'scaleX(-1)' } : undefined}>
        <b style={{ fontSize: `min(${130 / Math.max(3, text.length)}vw, 60vh)` }}>{text}</b><span>{unit}{tag && `, ${tag.toLowerCase()}`}</span>{trip && <span>{trip}</span>}
      </div>
    </div>
  );
}
