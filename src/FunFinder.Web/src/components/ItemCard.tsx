import { Link } from 'react-router-dom';
import type { ItemSummary } from '../api/client';
import {
  categoryIcon,
  categoryTint,
  formatDistance,
  formatEventTime,
  formatSightAvailability,
} from '../lib/format';

export default function ItemCard({ item }: { item: ItemSummary }) {
  const isEvent = item.type === 'Event';
  const sight = isEvent ? null : formatSightAvailability(item);

  return (
    <li className="card ev">
      <div className="img" style={{ background: categoryTint(item.categoryId) }}>
        <span aria-hidden="true">{categoryIcon(item.category)}</span>
        <span className="badge">{item.category}</span>
      </div>
      <div className="body">
        <h3>
          <Link to={`/items/${item.id}`}>{item.title}</Link>
        </h3>
        <div className="m">
          {isEvent ? (
            <>
              {formatEventTime(item.startsAt, item.endsAt)}
              {item.venueName && ` · ${item.venueName}`}
            </>
          ) : (
            <>
              <span className={sight?.open ? 'open' : undefined}>{sight?.text}</span> · Sight
            </>
          )}
        </div>
        <div className="m">
          <span className="dist">{formatDistance(item.distanceMiles)}</span> away
        </div>
        <div className="row">
          {item.sourceUrl && (
            <a className="src" href={item.sourceUrl} target="_blank" rel="noopener noreferrer">
              via {item.sourceName ?? 'source'} ↗
            </a>
          )}
        </div>
        <Link
          className="cta"
          to={`/items/${item.id}`}
          aria-label={`View details for ${item.title}`}
        >
          View details
        </Link>
      </div>
    </li>
  );
}
