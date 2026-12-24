import { useState } from 'react';
import { read, write } from '../services/settings';
export function useSetting<T>(key: string, fallback: T): [T, (v: T) => void] {
  const [v, set] = useState<T>(() => read(key, fallback));
  return [v, (x) => { set(x); write(key, x); }];
}
