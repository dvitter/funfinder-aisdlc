import { useState, type FormEvent } from 'react';
import { geocode, type GeocodeResult } from '../api/client';
import { useSettings } from '../hooks/useSettings';

/** Browser geolocation or a typed place (geocoded through the API). The location stays on this device. */
export default function LocationControl({ onDone }: { onDone?: () => void }) {
  const { update } = useSettings();
  const [text, setText] = useState('');
  const [matches, setMatches] = useState<GeocodeResult[]>([]);
  const [message, setMessage] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  function choose(lat: number, lng: number, label: string) {
    update({ place: { lat, lng, label } });
    setMatches([]);
    setMessage(null);
    onDone?.();
  }

  function useCurrent() {
    if (!navigator.geolocation) {
      setMessage('Your browser cannot share its location. Type a city or postcode instead.');
      return;
    }
    setBusy(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setBusy(false);
        choose(pos.coords.latitude, pos.coords.longitude, 'Your current location');
      },
      () => {
        setBusy(false);
        setMessage('Location access was denied. Type a city or postcode instead.');
      },
      { timeout: 10_000, maximumAge: 300_000 },
    );
  }

  async function lookUp(e: FormEvent) {
    e.preventDefault();
    const q = text.trim();
    if (!q) return;
    setBusy(true);
    setMessage(null);
    try {
      const found = await geocode(q);
      setMatches(found);
      if (found.length === 0) setMessage('No places found. Try a nearby city or a postcode.');
    } catch {
      setMessage('The place lookup is unavailable right now. Try again in a moment.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div>
      <button type="button" className="btn" onClick={useCurrent} disabled={busy}>
        ⌖ Use my current location
      </button>
      <p className="m">or enter a city or postcode</p>
      <form onSubmit={lookUp} style={{ display: 'flex', gap: 8 }}>
        <label className="visually-hidden" htmlFor="place-input">
          City or postcode
        </label>
        <input
          id="place-input"
          type="text"
          value={text}
          maxLength={200}
          onChange={(e) => setText(e.target.value)}
          placeholder="Austin, TX"
          style={{ flex: 1, minWidth: 0 }}
        />
        <button type="submit" className="btn sec" disabled={busy || !text.trim()}>
          Find
        </button>
      </form>
      <div role="status" aria-live="polite">
        {message && <p className="m">{message}</p>}
      </div>
      {matches.length > 0 && (
        <ul style={{ margin: '8px 0 0', padding: 0, listStyle: 'none' }}>
          {matches.map((m) => (
            <li key={`${m.lat},${m.lng}`}>
              <button
                type="button"
                className="pill"
                style={{ width: '100%', textAlign: 'left', marginBottom: 4 }}
                onClick={() => choose(m.lat, m.lng, m.label)}
              >
                {m.label}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
