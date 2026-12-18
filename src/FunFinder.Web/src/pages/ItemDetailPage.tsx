import { useQuery } from '@tanstack/react-query';
import { Link, useParams } from 'react-router-dom';
import { ApiError, getItem } from '../api/client';
import { formatEventTime } from '../lib/format';

export default function ItemDetailPage() {
  const id = Number(useParams().id);
  const valid = Number.isInteger(id) && id > 0;
  const query = useQuery({
    queryKey: ['item', id],
    queryFn: ({ signal }) => getItem(id, signal),
    enabled: valid,
    retry: (count, error) => !(error instanceof ApiError && error.status === 404) && count < 2,
  });

  const back = (
    <Link to="/" className="src">
      ← Back to results
    </Link>
  );

  if (!valid || (query.error instanceof ApiError && query.error.status === 404)) {
    return (
      <main className="wrap" style={{ display: 'block' }}>
        <div className="card detail">
          <h1>We could not find that item</h1>
          <p>It may have ended or been removed.</p>
          {back}
        </div>
      </main>
    );
  }
  if (query.isError) {
    return (
      <main className="wrap" style={{ display: 'block' }}>
        <div className="card detail error" role="alert">
          We could not load this item. {back}
        </div>
      </main>
    );
  }
  if (!query.data) {
    return (
      <main className="wrap" style={{ display: 'block' }}>
        <div className="card detail">Loading…</div>
      </main>
    );
  }

  const item = query.data;
  const isEvent = item.type === 'Event';
  return (
    <main className="wrap" style={{ display: 'block' }}>
      <article className="card detail">
        {back}
        <h1>{item.title}</h1>
        <p className="m">
          {item.category} · {isEvent ? 'Event' : 'Sight'}
        </p>
        <dl>
          <dt>{isEvent ? 'When' : 'Hours'}</dt>
          <dd>
            {isEvent
              ? formatEventTime(item.startsAt, item.endsAt)
              : (item.openingHours ?? 'Always open')}
          </dd>
          {item.venueName && (
            <>
              <dt>Venue</dt>
              <dd>{item.venueName}</dd>
            </>
          )}
          {item.address && (
            <>
              <dt>Address</dt>
              <dd>{item.address}</dd>
            </>
          )}
        </dl>
        {item.description && <p>{item.description}</p>}
        {item.sourceUrl && (
          <p>
            <a className="btn" href={item.sourceUrl} target="_blank" rel="noopener noreferrer">
              Go to source ↗
            </a>
          </p>
        )}
        <p className="m">
          {item.sourceAttribution ?? (item.sourceName ? `Source: ${item.sourceName}` : '')}
        </p>
      </article>
    </main>
  );
}
