import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';
import type { ItemSummary } from '../api/client';
import ResultsMap from './ResultsMap';

const fitBounds = vi.fn();
vi.mock('leaflet/dist/leaflet.css', () => ({}));
vi.mock('react-leaflet', () => ({
  MapContainer: ({ children }: { children: React.ReactNode }) => (
    <div data-testid="map">{children}</div>
  ),
  TileLayer: () => null,
  CircleMarker: ({
    children,
    pathOptions,
  }: {
    children: React.ReactNode;
    pathOptions?: { className?: string; color?: string; fillColor?: string };
  }) => (
    <div
      data-testid="marker"
      className={pathOptions?.className}
      data-color={pathOptions?.color ?? ''}
      data-fill={pathOptions?.fillColor ?? ''}
    >
      {children}
    </div>
  ),
  Popup: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
  useMap: () => ({ fitBounds }),
}));

const place = { lat: 38.9, lng: -77, label: 'Washington, DC' };
const items = [
  { id: 1, title: 'Museum', category: 'Arts & culture', lat: 38.91, lng: -77.01 },
  { id: 2, title: 'Gallery', category: 'Arts & culture', lat: 38.92, lng: -77.02 },
] as ItemSummary[];

describe('ResultsMap', () => {
  it('marks the visitor and every item, with a link to each detail page', () => {
    render(
      <MemoryRouter>
        <ResultsMap place={place} items={items} />
      </MemoryRouter>,
    );
    expect(screen.getByRole('region', { name: 'Map of results' })).toBeInTheDocument();
    expect(screen.getAllByTestId('marker')).toHaveLength(3);
    expect(screen.getAllByRole('link', { name: 'View details' })[1]).toHaveAttribute(
      'href',
      '/items/2',
    );
  });

  it('styles markers with token-backed classes, not colors set in code', () => {
    render(
      <MemoryRouter>
        <ResultsMap place={place} items={items} />
      </MemoryRouter>,
    );
    const markers = screen.getAllByTestId('marker');
    expect(markers[0]).toHaveClass('marker-me');
    expect(markers[1]).toHaveClass('marker-item');
    expect(markers[2]).toHaveClass('marker-item');
    for (const m of markers) {
      expect(m).toHaveAttribute('data-color', '');
      expect(m).toHaveAttribute('data-fill', '');
    }
  });

  it('fits the map to the place and the items', () => {
    render(
      <MemoryRouter>
        <ResultsMap place={place} items={items} />
      </MemoryRouter>,
    );
    expect(fitBounds).toHaveBeenCalledWith(
      [
        [38.9, -77],
        [38.91, -77.01],
        [38.92, -77.02],
      ],
      expect.objectContaining({ maxZoom: 15 }),
    );
  });
});
