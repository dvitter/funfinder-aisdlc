import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import App from './App';
import * as api from './api/client';
import { renderApp } from './test-utils';

vi.mock('./components/ResultsMap', () => ({ default: () => <div>map</div> }));
vi.mock('./api/client', async (orig) => ({
  ...(await orig<typeof api>()),
  getCategories: vi.fn(),
  searchItems: vi.fn(),
  getItem: vi.fn(),
  geocode: vi.fn(),
}));

const categories = [
  { id: 1, name: 'Music & concerts' },
  { id: 2, name: 'Food & drink' },
];

const event: api.ItemSummary = {
  id: 7,
  type: 'Event',
  title: 'Jazz Night',
  categoryId: 1,
  category: 'Music & concerts',
  lat: 41.9,
  lng: -87.6,
  venueName: 'Green Mill',
  address: null,
  startsAt: '2026-06-10T20:00:00Z',
  endsAt: '2026-06-10T22:00:00Z',
  openingHours: null,
  openStatus: null,
  distanceMiles: 1.24,
  score: 0.7,
  sourceName: 'Ticketmaster',
  sourceAttribution: 'x',
  sourceUrl: 'https://example.com/e',
};
const sight: api.ItemSummary = {
  ...event,
  id: 8,
  type: 'Sight',
  title: 'The Bean',
  startsAt: null,
  endsAt: null,
  venueName: null,
  openStatus: 'open',
  sourceName: 'OSM',
  distanceMiles: 3.6,
};

const SAVED = JSON.stringify({
  place: { lat: 41.88, lng: -87.63, label: 'Chicago, Illinois' },
  radiusMiles: 25,
  preset: 'today',
  custom: { from: '', to: '' },
  categories: [],
});

beforeEach(() => {
  localStorage.clear();
  vi.mocked(api.getCategories).mockResolvedValue(categories);
  vi.mocked(api.searchItems).mockResolvedValue({
    items: [event, sight],
    page: 1,
    pageSize: 20,
    total: 2,
    truncated: false,
  });
});
afterEach(() => vi.clearAllMocks());

describe('Discover page', () => {
  it('starts in Washington, DC for a first-time visitor and searches there', async () => {
    renderApp(<App />);
    expect(await screen.findByText('Jazz Night')).toBeInTheDocument();
    expect(screen.getByText(/Washington, District of Columbia/)).toBeInTheDocument();
    expect(api.searchItems).toHaveBeenCalledWith(
      expect.objectContaining({ lat: 38.9072, lng: -77.0369, radiusMiles: 25 }),
      expect.anything(),
    );
  });

  it('falls back to Washington, DC when saved settings have no place', async () => {
    localStorage.setItem(
      'funfinder.settings.v1',
      JSON.stringify({
        place: null,
        radiusMiles: 10,
        preset: 'today',
        custom: { from: '', to: '' },
        categories: [],
      }),
    );
    renderApp(<App />);
    expect(await screen.findByText('Jazz Night')).toBeInTheDocument();
    expect(api.searchItems).toHaveBeenCalledWith(
      expect.objectContaining({ lat: 38.9072, lng: -77.0369, radiusMiles: 10 }),
      expect.anything(),
    );
  });

  it('looks up a typed place and then shows results', async () => {
    vi.mocked(api.geocode).mockResolvedValue([
      { label: 'Chicago, Illinois, United States', lat: 41.88, lng: -87.63 },
    ]);
    renderApp(<App />);
    await userEvent.click(await screen.findByRole('button', { name: /Showing events near/ }));
    await userEvent.type(await screen.findByLabelText('City or postcode'), 'chicago');
    await userEvent.click(screen.getByRole('button', { name: 'Find' }));
    await userEvent.click(
      await screen.findByRole('button', { name: 'Chicago, Illinois, United States' }),
    );
    expect(await screen.findByText('Jazz Night')).toBeInTheDocument();
    expect(api.searchItems).toHaveBeenCalledWith(
      expect.objectContaining({
        lat: 41.88,
        lng: -87.63,
        radiusMiles: 25,
        categories: [],
        page: 1,
      }),
      expect.anything(),
    );
  });

  it('shows a friendly message when a place is not found', async () => {
    vi.mocked(api.geocode).mockResolvedValue([]);
    renderApp(<App />);
    await userEvent.click(await screen.findByRole('button', { name: /Showing events near/ }));
    await userEvent.type(await screen.findByLabelText('City or postcode'), 'zzzz');
    await userEvent.click(screen.getByRole('button', { name: 'Find' }));
    expect(await screen.findByText(/No places found/)).toBeInTheDocument();
  });

  it('explains denied geolocation', async () => {
    Object.defineProperty(navigator, 'geolocation', {
      configurable: true,
      value: { getCurrentPosition: (_ok: unknown, fail: () => void) => fail() },
    });
    renderApp(<App />);
    await userEvent.click(await screen.findByRole('button', { name: /Showing events near/ }));
    await userEvent.click(await screen.findByRole('button', { name: /Use my current location/ }));
    expect(await screen.findByText(/Location access was denied/)).toBeInTheDocument();
  });

  it('renders event and sight cards from saved settings', async () => {
    localStorage.setItem('funfinder.settings.v1', SAVED);
    renderApp(<App />);
    expect(await screen.findByText('Jazz Night')).toBeInTheDocument();
    expect(screen.getByText(/Green Mill/)).toBeInTheDocument();
    expect(screen.getByText('1.2 mi')).toBeInTheDocument();
    expect(screen.getByText('Always open')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'via Ticketmaster ↗' })).toHaveAttribute(
      'href',
      'https://example.com/e',
    );
  });

  it('sends the selected categories and radius, and persists them', async () => {
    localStorage.setItem('funfinder.settings.v1', SAVED);
    renderApp(<App />);
    await screen.findByText('Jazz Night');
    await userEvent.click(await screen.findByRole('checkbox', { name: 'Food & drink' }));
    await waitFor(() =>
      expect(api.searchItems).toHaveBeenLastCalledWith(
        expect.objectContaining({ categories: [2] }),
        expect.anything(),
      ),
    );
    expect(JSON.parse(localStorage.getItem('funfinder.settings.v1')!).categories).toEqual([2]);
  });

  it('changes the time window when a preset is chosen', async () => {
    localStorage.setItem('funfinder.settings.v1', SAVED);
    renderApp(<App />);
    await screen.findByText('Jazz Night');
    await userEvent.click(screen.getByRole('button', { name: 'This weekend' }));
    await waitFor(() => expect(api.searchItems).toHaveBeenCalledTimes(2));
    expect(screen.getByRole('button', { name: 'This weekend' })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
  });

  it('switches to the map view', async () => {
    localStorage.setItem('funfinder.settings.v1', SAVED);
    renderApp(<App />);
    await screen.findByText('Jazz Night');
    await userEvent.click(screen.getByRole('button', { name: /Map/ }));
    expect(screen.getByText('map')).toBeInTheDocument();
  });

  it('pages through results', async () => {
    localStorage.setItem('funfinder.settings.v1', SAVED);
    vi.mocked(api.searchItems).mockResolvedValue({
      items: [event],
      page: 1,
      pageSize: 20,
      total: 45,
      truncated: false,
    });
    renderApp(<App />);
    await screen.findByText('Page 1 of 3');
    await userEvent.click(screen.getByRole('button', { name: 'Next' }));
    await screen.findByText('Page 2 of 3');
    expect(api.searchItems).toHaveBeenLastCalledWith(
      expect.objectContaining({ page: 2 }),
      expect.anything(),
    );
  });

  it('shows an empty state and an error state with retry', async () => {
    localStorage.setItem('funfinder.settings.v1', SAVED);
    vi.mocked(api.searchItems).mockResolvedValueOnce({
      items: [],
      page: 1,
      pageSize: 20,
      total: 0,
      truncated: false,
    });
    const { unmount } = renderApp(<App />);
    expect(await screen.findByText(/Nothing found/)).toBeInTheDocument();
    unmount();

    vi.mocked(api.searchItems).mockRejectedValueOnce(new Error('down'));
    renderApp(<App />);
    expect(await screen.findByRole('alert')).toHaveTextContent('could not load results');
    await userEvent.click(screen.getByRole('button', { name: 'try again' }));
    expect(await screen.findByText('Jazz Night')).toBeInTheDocument();
  });
});

describe('Item detail page', () => {
  it('shows the item with attribution and a source link', async () => {
    vi.mocked(api.getItem).mockResolvedValue({
      id: 7,
      type: 'Event',
      title: 'Jazz Night',
      description: 'Live jazz.',
      categoryId: 1,
      category: 'Music & concerts',
      lat: 1,
      lng: 1,
      venueName: 'Green Mill',
      address: '4802 N Broadway',
      startsAt: '2026-06-10T20:00:00Z',
      endsAt: null,
      openingHours: null,
      timeZoneId: null,
      sourceName: 'Ticketmaster',
      sourceAttribution: 'Data from Ticketmaster',
      sourceUrl: 'https://example.com/e',
    });
    renderApp(<App />, '/items/7');
    expect(await screen.findByRole('heading', { name: 'Jazz Night' })).toBeInTheDocument();
    expect(screen.getByText('Data from Ticketmaster')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /Go to source/ })).toHaveAttribute(
      'href',
      'https://example.com/e',
    );
  });

  it('shows not-found for a missing item', async () => {
    vi.mocked(api.getItem).mockRejectedValue(new api.ApiError(404, 'nope'));
    renderApp(<App />, '/items/999');
    expect(await screen.findByRole('heading', { name: /could not find/ })).toBeInTheDocument();
  });
});

describe('Dark mode toggle', () => {
  it.each([
    ['Discover', '/'],
    ['Item detail', '/items/abc'],
    ['not-found', '/nowhere'],
  ])('is in the header on the %s page', async (_name, route) => {
    renderApp(<App />, route);
    expect(await screen.findByRole('button', { name: 'Dark mode' })).toBeInTheDocument();
  });

  it('keeps the mode when moving between pages', async () => {
    renderApp(<App />);
    await userEvent.click(await screen.findByRole('button', { name: 'Dark mode' }));
    await userEvent.click(await screen.findByRole('link', { name: 'View details for Jazz Night' }));
    expect(await screen.findByRole('button', { name: 'Dark mode', pressed: true })).toBeVisible();
    expect(document.documentElement.dataset.theme).toBe('dark');
  });
});
