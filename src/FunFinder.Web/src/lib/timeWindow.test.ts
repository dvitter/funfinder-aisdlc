import { describe, expect, it } from 'vitest';
import { windowFor } from './timeWindow';

const at = (y: number, mo: number, d: number, h: number, mi = 0) => new Date(y, mo - 1, d, h, mi);
// 2026-06-10 is a Wednesday.
const wed = at(2026, 6, 10, 10);

describe('windowFor', () => {
  it('now is the next two hours', () => {
    const w = windowFor('now', wed)!;
    expect(w.from).toEqual(wed);
    expect(w.to).toEqual(at(2026, 6, 10, 12));
  });

  it('today runs to local midnight', () => {
    expect(windowFor('today', wed)!.to).toEqual(at(2026, 6, 11, 0));
  });

  it('tonight starts at 6 pm and ends at 3 am', () => {
    const w = windowFor('tonight', wed)!;
    expect(w.from).toEqual(at(2026, 6, 10, 18));
    expect(w.to).toEqual(at(2026, 6, 11, 3));
  });

  it('tonight starts now when it is already evening', () => {
    const evening = at(2026, 6, 10, 20, 30);
    expect(windowFor('tonight', evening)!.from).toEqual(evening);
  });

  it('tonight after midnight still covers the rest of last night', () => {
    const late = at(2026, 6, 11, 1);
    const w = windowFor('tonight', late)!;
    expect(w.from).toEqual(late);
    expect(w.to).toEqual(at(2026, 6, 11, 3));
  });

  it('weekend is Friday 5 pm to Monday midnight', () => {
    const w = windowFor('weekend', wed)!;
    expect(w.from).toEqual(at(2026, 6, 12, 17));
    expect(w.to).toEqual(at(2026, 6, 15, 0));
  });

  it('weekend starts now when already inside it', () => {
    const sat = at(2026, 6, 13, 11);
    const w = windowFor('weekend', sat)!;
    expect(w.from).toEqual(sat);
    expect(w.to).toEqual(at(2026, 6, 15, 0));
  });

  it('weekend on Sunday ends the next day', () => {
    expect(windowFor('weekend', at(2026, 6, 14, 9))!.to).toEqual(at(2026, 6, 15, 0));
  });

  it('custom needs a valid, ordered range', () => {
    expect(windowFor('custom', wed, { from: '', to: '' })).toBeNull();
    expect(
      windowFor('custom', wed, { from: '2026-06-10T12:00', to: '2026-06-10T11:00' }),
    ).toBeNull();
    expect(windowFor('custom', wed, { from: 'nope', to: '2026-06-10T11:00' })).toBeNull();
    const w = windowFor('custom', wed, { from: '2026-06-10T12:00', to: '2026-06-10T14:00' })!;
    expect(w.from).toEqual(at(2026, 6, 10, 12));
    expect(w.to).toEqual(at(2026, 6, 10, 14));
  });
});
