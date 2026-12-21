/** The single typed API client. Components never call fetch directly. Types mirror the API's OpenAPI document. */

const BASE = import.meta.env.VITE_API_URL ?? '';

export interface Category {
  id: number;
  name: string;
}

export interface ItemSummary {
  id: number;
  type: 'Event' | 'Sight';
  title: string;
  categoryId: number;
  category: string;
  lat: number;
  lng: number;
  venueName: string | null;
  address: string | null;
  startsAt: string | null;
  endsAt: string | null;
  openingHours: string | null;
  openStatus: 'open' | 'unknown' | null;
  distanceMiles: number;
  score: number;
  sourceName: string | null;
  sourceAttribution: string | null;
  sourceUrl: string | null;
}

export interface SearchResult {
  items: ItemSummary[];
  page: number;
  pageSize: number;
  total: number;
  /** True when more matches existed than were ranked, so `total` is a lower bound. */
  truncated: boolean;
}

export interface ItemDetail {
  id: number;
  type: 'Event' | 'Sight';
  title: string;
  description: string | null;
  categoryId: number;
  category: string;
  lat: number;
  lng: number;
  venueName: string | null;
  address: string | null;
  startsAt: string | null;
  endsAt: string | null;
  openingHours: string | null;
  timeZoneId: string | null;
  sourceName: string | null;
  sourceAttribution: string | null;
  sourceUrl: string | null;
}

export interface GeocodeResult {
  label: string;
  lat: number;
  lng: number;
}

export interface SearchParams {
  lat: number;
  lng: number;
  radiusMiles: number;
  from: string;
  to: string;
  categories: number[];
  page: number;
  pageSize: number;
}

export class ApiError extends Error {
  readonly status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

async function get<T>(path: string, signal?: AbortSignal): Promise<T> {
  const response = await fetch(`${BASE}${path}`, {
    signal,
    headers: { Accept: 'application/json' },
  });
  if (!response.ok) {
    throw new ApiError(response.status, `Request failed (${response.status})`);
  }
  return (await response.json()) as T;
}

export function getCategories(signal?: AbortSignal): Promise<Category[]> {
  return get('/api/categories', signal);
}

export function searchItems(p: SearchParams, signal?: AbortSignal): Promise<SearchResult> {
  const q = new URLSearchParams({
    lat: String(p.lat),
    lng: String(p.lng),
    radiusMiles: String(p.radiusMiles),
    from: p.from,
    to: p.to,
    page: String(p.page),
    pageSize: String(p.pageSize),
  });
  p.categories.forEach((id) => q.append('categories', String(id)));
  return get(`/api/items?${q}`, signal);
}

export function getItem(id: number, signal?: AbortSignal): Promise<ItemDetail> {
  return get(`/api/items/${id}`, signal);
}

export function geocode(query: string, signal?: AbortSignal): Promise<GeocodeResult[]> {
  return get(`/api/geocode?q=${encodeURIComponent(query)}`, signal);
}
