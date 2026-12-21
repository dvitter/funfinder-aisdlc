import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import type { CustomRange, Preset } from '../lib/timeWindow';

export interface Place {
  lat: number;
  lng: number;
  label: string;
}

export interface Settings {
  place: Place | null;
  radiusMiles: number;
  preset: Preset;
  custom: CustomRange;
  categories: number[];
}

const KEY = 'funfinder.settings.v1';

/** Where a first-time visitor starts until they set their own location. */
export const DEFAULT_PLACE: Place = {
  lat: 38.9072,
  lng: -77.0369,
  label: 'Washington, District of Columbia',
};

export const DEFAULT_SETTINGS: Settings = {
  place: DEFAULT_PLACE,
  radiusMiles: 25,
  preset: 'today',
  custom: { from: '', to: '' },
  categories: [],
};

function load(): Settings {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) {
      const saved = JSON.parse(raw) as Partial<Settings>;
      // Older saved settings may have no place; start in the default city rather than asking.
      return { ...DEFAULT_SETTINGS, ...saved, place: saved.place ?? DEFAULT_PLACE };
    }
  } catch {
    // Corrupt or unavailable storage: fall back to defaults.
  }
  return DEFAULT_SETTINGS;
}

interface SettingsContextValue {
  settings: Settings;
  update: (patch: Partial<Settings>) => void;
}

const SettingsContext = createContext<SettingsContextValue | null>(null);

/** Persists the visitor's choices on this device only (FR-2, FR-27). Nothing is sent to the server. */
export function SettingsProvider({ children }: { children: ReactNode }) {
  const [settings, setSettings] = useState<Settings>(load);

  useEffect(() => {
    try {
      localStorage.setItem(KEY, JSON.stringify(settings));
    } catch {
      // Storage full or blocked: settings simply do not persist.
    }
  }, [settings]);

  const update = useCallback(
    (patch: Partial<Settings>) => setSettings((s) => ({ ...s, ...patch })),
    [],
  );
  const value = useMemo(() => ({ settings, update }), [settings, update]);
  return <SettingsContext.Provider value={value}>{children}</SettingsContext.Provider>;
}

export function useSettings(): SettingsContextValue {
  const ctx = useContext(SettingsContext);
  if (!ctx) throw new Error('useSettings must be used inside SettingsProvider');
  return ctx;
}
