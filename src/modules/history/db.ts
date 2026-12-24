import type { TripData } from '../../types';
let opened: Promise<IDBDatabase> | null = null;
const wait = <T>(r: IDBRequest<T>) => new Promise<T>((ok, ko) => { r.onsuccess = () => ok(r.result); r.onerror = () => ko(r.error); });

function db(): Promise<IDBDatabase> {
  opened ??= new Promise<IDBDatabase>((ok, ko) => {
    const r = indexedDB.open('speedometer', 1);
    r.onupgradeneeded = () => { r.result.createObjectStore('trips', { keyPath: 'id' }).createIndex('start', 'start'); };
    r.onsuccess = () => ok(r.result);
    r.onerror = () => ko(r.error);
  }).catch((e) => { opened = null; throw e; });
  return opened;
}
const trips = async (mode: IDBTransactionMode) => (await db()).transaction('trips', mode).objectStore('trips');

export const saveTrip = async (t: TripData) => { await wait((await trips('readwrite')).put(t)); };
export const deleteTrip = async (id: string) => { await wait((await trips('readwrite')).delete(id)); };
/** Du plus récent au plus ancien. */
export const listTrips = async (): Promise<TripData[]> => (await wait((await trips('readonly')).index('start').getAll() as IDBRequest<TripData[]>)).reverse();
