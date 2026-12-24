/** Préférences de cet appareil. Le stockage peut manquer (navigation privée) : on s'en passe alors. */
export function read<T>(key: string, fallback: T): T {
  try { return (JSON.parse(localStorage.getItem('speedo.' + key) ?? 'null') as T | null) ?? fallback; } catch { return fallback; }
}
export function write(key: string, value: unknown): void {
  try { localStorage.setItem('speedo.' + key, JSON.stringify(value)); } catch { /* sans mémoire */ }
}
