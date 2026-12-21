import type { SearchResult } from '../api/client';
import { PRESET_LABELS, type Preset } from '../lib/timeWindow';

interface Props {
  data: SearchResult | undefined;
  preset: Preset;
  radiusMiles: number;
  view: 'list' | 'map';
  onViewChange: (view: 'list' | 'map') => void;
}

export default function ResultsBar({ data, preset, radiusMiles, view, onViewChange }: Props) {
  return (
    <div className="card bar">
      <span aria-live="polite">
        {data ? (
          <>
            <b>
              {data.total}
              {data.truncated ? '+' : ''}
            </b>{' '}
            results for <b>{PRESET_LABELS[preset]}</b> within <b>{radiusMiles} mi</b>
          </>
        ) : (
          'Loading…'
        )}
      </span>
      <div className="tog" role="group" aria-label="View">
        <button type="button" aria-pressed={view === 'list'} onClick={() => onViewChange('list')}>
          ▦ List
        </button>
        <button type="button" aria-pressed={view === 'map'} onClick={() => onViewChange('map')}>
          🗺 Map
        </button>
      </div>
    </div>
  );
}
