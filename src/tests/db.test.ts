import 'fake-indexeddb/auto';
import { expect, test } from 'vitest';
import { deleteTrip, listTrips, saveTrip } from '../modules/history/db';
import { Trip } from '../modules/analytics/trip';
test('IndexedDB : enregistrer, trier, remplacer, supprimer', async () => {
  const t = (start: number) => ({ ...new Trip('car', 'gps').toData(), id: 't' + start, start, end: start + 9 });
  await saveTrip(t(1)); await saveTrip(t(2)); await saveTrip({ ...t(1), max: 7 });
  expect((await listTrips()).map((x) => [x.id, x.max])).toEqual([['t2', 0], ['t1', 7]]);
  await deleteTrip('t2'); expect(await listTrips()).toHaveLength(1);
});
