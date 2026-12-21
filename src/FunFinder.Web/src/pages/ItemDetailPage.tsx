import type { ReactNode } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Link, useParams } from 'react-router-dom';
import { ApiError, getItem, type ItemDetail } from '../api/client';
import { formatEventTime } from '../lib/format';

const BackLink = () => (
  <Link to="/" className="src">
    ← Back to results
  </Link>
);

function Shell({ children }: { children: ReactNode }) {
  return (
    <main className="wrap" style={{ display: 'block' }}>
      {children}
    </main>
  );
}

function DetailBody({ item }: { item: ItemDetail }) {
  const isEvent = item.type === 'Event';
  return (
    <article className="card detail">
      <BackLink />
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
  );
}

export default function ItemDetailPage() {
  const id = Number(useParams().id);
  const valid = Number.isInteger(id) && id > 0;
  const query = useQuery({
    queryKey: ['item', id],
    queryFn: ({ signal }) => getItem(id, signal),
    enabled: valid,
    retry: (count, error) => !(error instanceof ApiError && error.status === 404) && count < 2,
  });

  if (!valid || (query.error instanceof ApiError && query.error.status === 404)) {
    return (
      <Shell>
        <div className="card detail">
          <h1>We could not find that item</h1>
          <p>It may have ended or been removed.</p>
          <BackLink />
        </div>
      </Shell>
    );
  }
  if (query.isError) {
    return (
      <Shell>
        <div className="card detail error" role="alert">
          We could not load this item. <BackLink />
        </div>
      </Shell>
    );
  }
  if (!query.data) {
    return (
      <Shell>
        <div className="card detail">Loading…</div>
      </Shell>
    );
  }
  return (
    <Shell>
      <DetailBody item={query.data} />
    </Shell>
  );
}
