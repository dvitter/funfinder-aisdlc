import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { getCategories } from '../api/client';
import Filters from '../components/Filters';
import LocationControl from '../components/LocationControl';
import ResultsBar from '../components/ResultsBar';
import ResultsPanel from '../components/ResultsPanel';
import { useSearchResults } from '../hooks/useSearchResults';
import { useSettings } from '../hooks/useSettings';

export default function DiscoverPage() {
  const { settings } = useSettings();
  const [view, setView] = useState<'list' | 'map'>('list');
  const { place, radiusMiles, preset } = settings;
  const { results, enabled, range, page, setPage, totalPages } = useSearchResults();

  const categoriesQuery = useQuery({
    queryKey: ['categories'],
    queryFn: ({ signal }) => getCategories(signal),
    staleTime: Infinity,
  });

  const items = results.data?.items ?? [];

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
            <ResultsBar
              data={results.data}
              preset={preset}
              radiusMiles={radiusMiles}
              view={view}
              onViewChange={setView}
            />

            {results.isError && (
              <div className="card state error" role="alert">
                We could not load results. Check your connection and{' '}
                <button type="button" className="btn sec" onClick={() => void results.refetch()}>
                  try again
                </button>
              </div>
            )}

            {results.data && items.length === 0 && (
              <div className="card state">
                Nothing found. Try a larger distance, a longer time window or fewer categories.
              </div>
            )}

            {items.length > 0 && (
              <ResultsPanel
                items={items}
                place={place}
                view={view}
                page={page}
                totalPages={totalPages}
                onPageChange={setPage}
              />
            )}
          </>
        )}
      </main>
    </div>
  );
}
