import { describe, expect, it } from 'vitest';
import { formatDistance, formatSightAvailability } from './format';

describe('format', () => {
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
