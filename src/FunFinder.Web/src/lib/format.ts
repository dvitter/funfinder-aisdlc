import type { ItemSummary } from '../api/client';

const timeFmt = new Intl.DateTimeFormat(undefined, { hour: 'numeric', minute: '2-digit' });
const dayFmt = new Intl.DateTimeFormat(undefined, { weekday: 'short' });

export function formatDistance(miles: number): string {
  return miles < 10 ? `${miles.toFixed(1)} mi` : `${Math.round(miles)} mi`;
}

export function formatEventTime(startsAt: string | null, endsAt: string | null): string {
  if (!startsAt) return 'Time to be confirmed';
  const start = new Date(startsAt);
  const day = dayFmt.format(start);
  const range = endsAt
    ? `${timeFmt.format(start)}–${timeFmt.format(new Date(endsAt))}`
    : timeFmt.format(start);
  return `${day} ${range}`;
}

export type Availability = { text: string; open: boolean };

export function formatSightAvailability(
  item: Pick<ItemSummary, 'openStatus' | 'openingHours'>,
): Availability {
  if (item.openStatus === 'unknown') return { text: 'Opening hours unknown', open: false };
  return item.openingHours ? { text: 'Open', open: true } : { text: 'Always open', open: true };
}

const TINTS = ['#e7eefc', '#e6f4ea', '#fff3e0', '#e3f2fd', '#fce4ec', '#e0f2f1'];
const ICONS: Record<string, string> = {
  'Music & concerts': '🎷',
  'Sports & outdoors': '🌿',
  'Arts & culture': '🖼️',
  'Food & drink': '🌮',
  'Family & kids': '🧸',
  'Nightlife & social': '🎲',
  'Community & learning': '📚',
  'Film & comedy': '🎤',
};

export function categoryTint(categoryId: number): string {
  return TINTS[categoryId % TINTS.length];
}

export function categoryIcon(name: string): string {
  return ICONS[name] ?? '📍';
}
