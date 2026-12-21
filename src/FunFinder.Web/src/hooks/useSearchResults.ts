import { useMemo, useState } from 'react';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { searchItems } from '../api/client';
import { windowFor } from '../lib/timeWindow';
import { useSettings } from './useSettings';

export const PAGE_SIZE = 20;

/** Runs the search for the saved settings and the current page; resets to page 1 when a filter changes. */
export function useSearchResults() {
  const { settings } = useSettings();
  const [page, setPage] = useState(1);
  const { place, radiusMiles, preset, custom, categories } = settings;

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

  return { results, enabled, range, page, setPage, totalPages };
}
