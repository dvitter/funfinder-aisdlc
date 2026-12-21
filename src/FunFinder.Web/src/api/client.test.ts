import { afterEach, describe, expect, it, vi } from 'vitest';
import { ApiError, geocode, getCategories, getItem, searchItems } from './client';

function mockFetch(response: Partial<Response> & { json?: () => Promise<unknown> }) {
  const fn = vi.fn().mockResolvedValue({ ok: true, status: 200, ...response });
  vi.stubGlobal('fetch', fn);
  return fn;
}

afterEach(() => vi.unstubAllGlobals());

describe('api client', () => {
  it('builds the search query string with repeated category ids', async () => {
    const fetchFn = mockFetch({ json: async () => ({ items: [] }) });
    await searchItems({
      lat: 38.9,
      lng: -77,
      radiusMiles: 25,
      from: '2026-12-21T00:00:00Z',
      to: '2026-12-22T00:00:00Z',
      categories: [1, 3],
      page: 2,
      pageSize: 20,
    });
    const url = new URL(String(fetchFn.mock.calls[0][0]), 'http://x');
    expect(url.pathname).toBe('/api/items');
    expect(url.searchParams.get('radiusMiles')).toBe('25');
    expect(url.searchParams.get('page')).toBe('2');
    expect(url.searchParams.getAll('categories')).toEqual(['1', '3']);
  });

  it('requests categories, an item and a geocode lookup from the right routes', async () => {
    const fetchFn = mockFetch({ json: async () => [] });
    await getCategories();
    await getItem(7);
    await geocode('St. Louis, MO');
    const urls = fetchFn.mock.calls.map((c) => String(c[0]));
    expect(urls[0]).toContain('/api/categories');
    expect(urls[1]).toContain('/api/items/7');
    expect(urls[2]).toContain('/api/geocode?q=St.%20Louis%2C%20MO');
  });

  it('throws an ApiError carrying the status for a failed response', async () => {
    mockFetch({ ok: false, status: 404 });
    const error = await getItem(99).catch((e: unknown) => e);
    expect(error).toBeInstanceOf(ApiError);
    expect((error as ApiError).status).toBe(404);
  });
});
