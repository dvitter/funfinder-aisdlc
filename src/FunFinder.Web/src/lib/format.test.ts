import { describe, expect, it } from 'vitest';
import { categoryTintClass, formatDistance, formatSightAvailability } from './format';

describe('format', () => {
  it('gives each category one of six tint classes, so the color comes from a token', () => {
    expect(categoryTintClass(0)).toBe('tint-0');
    expect(categoryTintClass(5)).toBe('tint-5');
    expect(categoryTintClass(6)).toBe('tint-0');
    expect(categoryTintClass(8)).toBe('tint-2');
  });

  it('formats distances', () => {
    expect(formatDistance(1.234)).toBe('1.2 mi');
    expect(formatDistance(12.6)).toBe('13 mi');
  });

  it('describes sight availability', () => {
    expect(formatSightAvailability({ openStatus: 'open', openingHours: null })).toEqual({
      text: 'Always open',
      open: true,
    });
    expect(
      formatSightAvailability({ openStatus: 'open', openingHours: 'Mo-Su 09:00-17:00' }),
    ).toEqual({ text: 'Open', open: true });
    expect(formatSightAvailability({ openStatus: 'unknown', openingHours: 'x' })).toEqual({
      text: 'Opening hours unknown',
      open: false,
    });
  });
});
