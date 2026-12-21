import type { ItemSummary } from '../api/client';
import type { Place } from '../hooks/useSettings';
import ItemCard from './ItemCard';
import ResultsMap from './ResultsMap';

interface Props {
  items: ItemSummary[];
  place: Place;
  view: 'list' | 'map';
  page: number;
  totalPages: number;
  onPageChange: (page: number) => void;
}

export default function ResultsPanel({
  items,
  place,
  view,
  page,
  totalPages,
  onPageChange,
}: Props) {
  return (
    <>
      {view === 'list' ? (
        <ul className="grid">
          {items.map((item) => (
            <ItemCard key={item.id} item={item} />
          ))}
        </ul>
      ) : (
        <ResultsMap place={place} items={items} />
      )}
      {totalPages > 1 && (
        <nav className="pager" aria-label="Pages">
          <button
            type="button"
            className="btn sec"
            disabled={page <= 1}
            onClick={() => onPageChange(page - 1)}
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
            onClick={() => onPageChange(page + 1)}
          >
            Next
          </button>
        </nav>
      )}
    </>
  );
}
