import { useState } from 'react';
import { Link, NavLink } from 'react-router-dom';
import { useSettings } from '../hooks/useSettings';
import LocationControl from './LocationControl';
import ThemeToggle from './ThemeToggle';

export default function Header() {
  const { settings } = useSettings();
  const [open, setOpen] = useState(false);
  const label = settings.place?.label ?? 'Set your location';
  const short = label.split(',').slice(0, 2).join(',');

  return (
    <>
      <header className="top">
        <Link to="/" className="logo" aria-label="FunFinder home">
          Fun<b>Finder</b>
        </Link>
        <button
          type="button"
          className="loc-btn"
          aria-expanded={open}
          aria-controls="loc-panel"
          onClick={() => setOpen((o) => !o)}
        >
          {settings.place ? 'Showing events near' : 'Where are you?'}
          <b>
            <span aria-hidden="true">📍</span> {short}
          </b>
        </button>
        <ThemeToggle />
        {open && (
          <div id="loc-panel" className="card loc-panel">
            <LocationControl onDone={() => setOpen(false)} />
          </div>
        )}
      </header>
      <nav className="sub" aria-label="Main">
        <NavLink to="/" end>
          Discover
        </NavLink>
      </nav>
    </>
  );
}
