import type { Category } from '../api/client';
import { useSettings } from '../hooks/useSettings';
import { PRESET_LABELS, type Preset } from '../lib/timeWindow';

const PRESETS: Preset[] = ['now', 'today', 'tonight', 'weekend', 'custom'];

export default function Filters({ categories }: { categories: Category[] }) {
  const { settings, update } = useSettings();

  function toggleCategory(id: number) {
    const next = settings.categories.includes(id)
      ? settings.categories.filter((c) => c !== id)
      : [...settings.categories, id];
    update({ categories: next });
  }

  return (
    <aside className="card filters" aria-label="Filters">
      <section className="time">
        <h2>When are you free?</h2>
        <div className="pills">
          {PRESETS.map((p) => (
            <button
              key={p}
              type="button"
              className="pill"
              aria-pressed={settings.preset === p}
              onClick={() => update({ preset: p })}
            >
              {PRESET_LABELS[p]}
            </button>
          ))}
        </div>
        {settings.preset === 'custom' && (
          <div className="custom-range">
            <label>
              From
              <input
                type="datetime-local"
                value={settings.custom.from}
                onChange={(e) => update({ custom: { ...settings.custom, from: e.target.value } })}
              />
            </label>
            <label>
              To
              <input
                type="datetime-local"
                value={settings.custom.to}
                onChange={(e) => update({ custom: { ...settings.custom, to: e.target.value } })}
              />
            </label>
          </div>
        )}
      </section>
      <section className="range">
        <h2>
          <label htmlFor="radius">Distance</label>
        </h2>
        <input
          id="radius"
          type="range"
          min={1}
          max={100}
          value={settings.radiusMiles}
          onChange={(e) => update({ radiusMiles: Number(e.target.value) })}
        />
        <div className="range-labels">
          <span>1 mi</span>
          <b>{settings.radiusMiles} mi</b>
          <span>100 mi</span>
        </div>
      </section>
      <section className="cats">
        <h2>Category</h2>
        {categories.map((c) => {
          const selected = settings.categories.includes(c.id);
          return (
            <label key={c.id} className={`chk${selected ? ' sel' : ''}`}>
              <input type="checkbox" checked={selected} onChange={() => toggleCategory(c.id)} />
              {c.name}
            </label>
          );
        })}
      </section>
    </aside>
  );
}
