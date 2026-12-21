import { useMemo, useState } from 'react';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { getCategories, searchItems } from '../api/client';
import Filters from '../components/Filters';
import ItemCard from '../components/ItemCard';
import LocationControl from '../components/LocationControl';
import ResultsMap from '../components/ResultsMap';
import { useSettings } from '../hooks/useSettings';
import { PRESET_LABELS, windowFor } from '../lib/timeWindow';

const PAGE_SIZE = 20;

export default function DiscoverPage() {
  const { settings } = useSettings();
  const [view, setView] = useState<'list' | 'map'>('list');
  const [page, setPage] = useState(1);
  const { place, radiusMiles, preset, custom, categories } = settings;

  const categoriesQuery = useQuery({
    queryKey: ['categories'],
    queryFn: ({ signal }) => getCategories(signal),
    staleTime: Infinity,
  });

  // The window is anchored when the settings change, so the query key stays stable between renders.
  const range = useMemo(() => windowFor(preset, new Date(), custom), [preset, custom]);
  const from = range?.from.toISOString();
  const to = range?.to.toISOString();
  const enabled = place !== null && range !== null;

  const results = useQuery({
    queryKey: ['items', place?.lat, place?.lng, radiusMiles, from, to, categories, page],
    queryFn: ({ signal }) =>
      searchItems(
        {
          lat: place!.lat,
          lng: place!.lng,
          radiusMiles,
          from: from!,
          to: to!,
          categories,
          page,
          pageSize: PAGE_SIZE,
        },
        signal,
      ),
    enabled,
    placeholderData: keepPreviousData,
  });

  const totalPages = results.data ? Math.max(1, Math.ceil(results.data.total / PAGE_SIZE)) : 1;
  const filterKey = `${place?.lat}${place?.lng}${radiusMiles}${preset}${custom.from}${custom.to}${categories.join()}`;
  const [lastKey, setLastKey] = useState(filterKey);
  if (lastKey !== filterKey) {
    setLastKey(filterKey);
    setPage(1);
  }

  return (
    <div className="wrap">
      <Filters categories={categoriesQuery.data ?? []} />
      <main>
        <div className="card hero">
          <h1>
            {place
              ? `Free ${preset === 'tonight' ? 'tonight' : 'soon'} near ${place.label.split(',')[0]}?`
              : 'Free tonight?'}
          </h1>
          <p>Events and sights near you, open when you are. No sign-up needed.</p>
        </div>

        {!place && (
          <div className="card state">
            <h2>Where are you?</h2>
            <p>Share your location or enter a place to see what is on.</p>
            <div style={{ maxWidth: 360, margin: '0 auto', textAlign: 'left' }}>
              <LocationControl />
            </div>
          </div>
        )}

        {place && !range && (
          <div className="card state">Choose a start and end time to see results.</div>
        )}

        {enabled && (
          <>
            <div className="card bar">
              <span aria-live="polite">
                {results.data ? (
                  <>
                    <b>
                      {results.data.total}
                      {results.data.truncated ? '+' : ''}
                    </b>{' '}
                    results for <b>{PRESET_LABELS[preset]}</b> within <b>{radiusMiles} mi</b>
                  </>
                ) : (
                  'Loading…'
                )}
              </span>
              <div className="tog" role="group" aria-label="View">
                <button
                  type="button"
                  aria-pressed={view === 'list'}
                  onClick={() => setView('list')}
                >
                  ▦ List
                </button>
                <button type="button" aria-pressed={view === 'map'} onClick={() => setView('map')}>
                  🗺 Map
                </button>
              </div>
            </div>

            {results.isError && (
              <div className="card state error" role="alert">
                We could not load results. Check your connection and{' '}
                <button type="button" className="btn sec" onClick={() => void results.refetch()}>
                  try again
                </button>
              </div>
            )}

            {results.data && results.data.items.length === 0 && (
              <div className="card state">
                Nothing found. Try a larger distance, a longer time window or fewer categories.
              </div>
            )}

            {results.data && results.data.items.length > 0 && (
              <>
                {view === 'list' ? (
                  <ul className="grid">
                    {results.data.items.map((item) => (
                      <ItemCard key={item.id} item={item} />
                    ))}
                  </ul>
                ) : (
                  <ResultsMap place={place} items={results.data.items} />
                )}
                {totalPages > 1 && (
                  <nav className="pager" aria-label="Pages">
                    <button
                      type="button"
                      className="btn sec"
                      disabled={page <= 1}
                      onClick={() => setPage(page - 1)}
                    >
                      Previous
                    </button>
                    <span>
                      Page {page} of {totalPages}
                    </span>
                    <button
                      type="button"
                      className="btn sec"
                      disabled={page >= totalPages}
                      onClick={() => setPage(page + 1)}
                    >
                      Next
                    </button>
                  </nav>
                )}
              </>
            )}
          </>
        )}
      </main>
    </div>
  );
}
