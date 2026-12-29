import assert from 'node:assert/strict';
import test from 'node:test';
import { decorationFor, decorationPreviews } from '../src/lib/seasonal-calendar.ts';

test('season and holiday boundaries follow Brussels time', () => {
  const cases = [
    ['2026-09-14T10:00:00Z', 'summer', undefined], ['2026-09-15T10:00:00Z', 'autumn', undefined],
    ['2026-10-31T10:00:00Z', 'autumn', 'halloween'], ['2026-11-01T10:00:00Z', 'winter', undefined],
    ['2026-12-06T10:00:00Z', 'winter', undefined], ['2026-12-07T10:00:00Z', 'winter', 'christmas'],
    ['2026-12-26T10:00:00Z', 'winter', 'christmas'], ['2026-12-27T10:00:00Z', 'winter', undefined],
    ['2026-12-31T22:59:59Z', 'winter', undefined], ['2026-12-31T23:00:00Z', 'winter', 'newyear'],
    ['2027-01-10T10:00:00Z', 'winter', 'newyear'], ['2027-01-11T10:00:00Z', 'winter', undefined],
    ['2027-02-01T10:00:00Z', 'winter', 'valentine'], ['2027-02-15T10:00:00Z', 'winter', 'valentine'],
    ['2027-02-16T10:00:00Z', 'winter', undefined], ['2027-03-01T10:00:00Z', 'spring', undefined],
    ['2027-03-27T10:00:00Z', 'spring', undefined], ['2027-03-28T10:00:00Z', 'spring', 'easter'],
    ['2027-03-29T10:00:00Z', 'spring', 'easter'], ['2027-03-30T10:00:00Z', 'spring', undefined],
    ['2027-05-31T10:00:00Z', 'spring', undefined], ['2027-06-01T10:00:00Z', 'summer', undefined],
  ];
  for (const [date, season, holiday] of cases) assert.deepEqual(decorationFor(new Date(date)), { season, holiday }, date);
});

test('all preview choices map to season and optional holiday', () => {
  assert.equal(Object.keys(decorationPreviews).length, 9);
  assert.deepEqual(decorationPreviews.halloween, { season: 'autumn', holiday: 'halloween' });
});
