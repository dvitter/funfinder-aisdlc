export type Preset = 'now' | 'today' | 'tonight' | 'weekend' | 'custom';

export interface CustomRange {
  /** Values from <input type="datetime-local">, interpreted in the browser's local time. */
  from: string;
  to: string;
}

export interface Window {
  from: Date;
  to: Date;
}

const HOUR = 3_600_000;

function atLocal(base: Date, dayOffset: number, hour: number): Date {
  return new Date(base.getFullYear(), base.getMonth(), base.getDate() + dayOffset, hour, 0, 0, 0);
}

function tonightWindow(now: Date): Window {
  const sixPm = atLocal(now, 0, 18);
  const threeAm = atLocal(now, 0, 3);
  // After midnight but before 3 am we are still in "last night".
  if (now < threeAm) return { from: now, to: threeAm };
  return { from: now > sixPm ? now : sixPm, to: atLocal(now, 1, 3) };
}

function weekendWindow(now: Date): Window {
  const day = now.getDay(); // 0 = Sunday
  const monday = atLocal(now, day === 0 ? 1 : 8 - day, 0);
  const friday = atLocal(monday, -3, 17);
  return { from: now > friday ? now : friday, to: monday };
}

function customWindow(custom?: CustomRange): Window | null {
  if (!custom?.from || !custom.to) return null;
  const from = new Date(custom.from);
  const to = new Date(custom.to);
  if (Number.isNaN(from.getTime()) || Number.isNaN(to.getTime()) || to <= from) return null;
  return { from, to };
}

/** Pure: the free window for a preset, in local time. Returns null for an invalid custom range. */
export function windowFor(preset: Preset, now: Date, custom?: CustomRange): Window | null {
  switch (preset) {
    case 'now':
      return { from: now, to: new Date(now.getTime() + 2 * HOUR) };
    case 'today':
      return { from: now, to: atLocal(now, 1, 0) };
    case 'tonight':
      return tonightWindow(now);
    case 'weekend':
      return weekendWindow(now);
    case 'custom':
      return customWindow(custom);
  }
}

export const PRESET_LABELS: Record<Preset, string> = {
  now: 'Now',
  today: 'Today',
  tonight: 'Tonight',
  weekend: 'This weekend',
  custom: 'Custom range…',
};
