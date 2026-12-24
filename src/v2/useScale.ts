import { useMemo, useRef } from 'react';
import { scaleFor, type Scale } from '../modules/speedometer/scale';

/** Échelle du cadran : grandit avec la vitesse maximale, ne rétrécit pas tant que `key` ne change pas. */
export function useScale(key: string, base: number, peak: number): Scale {
  const held = useRef({ key: '', top: 0 }), wanted = scaleFor(Math.max(base, peak > base * 0.98 ? peak * 1.12 : 0)).top;
  if (held.current.key !== key || wanted > held.current.top) held.current = { key, top: wanted };
  const { top } = held.current;
  return useMemo(() => scaleFor(top), [top]);
}
