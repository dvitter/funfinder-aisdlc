import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import type { ItemSummary } from '../api/client';
import { renderApp } from '../test-utils';
import ResultsPanel from './ResultsPanel';

vi.mock('./ResultsMap', () => ({ default: () => <div>map</div> }));

const place = { lat: 38.9, lng: -77, label: 'Washington, DC' };
const item = (id: number, title: string): ItemSummary => ({
  id,
  type: 'Sight',
  title,
  categoryId: 3,
  category: 'Arts & culture',
  lat: 38.9,
  lng: -77,
  venueName: null,
  address: null,
  startsAt: null,
  endsAt: null,
  openingHours: null,
  openStatus: null,
  distanceMiles: 1,
  score: 0.5,
  sourceName: null,
  sourceAttribution: null,
  sourceUrl: null,
});
const items = [item(1, 'Museum'), item(2, 'Gallery')];

describe('ResultsPanel', () => {
  it('lists the items in list view and shows the map in map view', () => {
    const { unmount } = renderApp(
      <ResultsPanel
        items={items}
        place={place}
        view="list"
        page={1}
        totalPages={1}
        onPageChange={vi.fn()}
      />,
    );
    expect(screen.getByText('Museum')).toBeInTheDocument();
    expect(screen.queryByRole('navigation', { name: 'Pages' })).not.toBeInTheDocument();
    unmount();
    renderApp(
      <ResultsPanel
        items={items}
        place={place}
        view="map"
        page={1}
        totalPages={1}
        onPageChange={vi.fn()}
      />,
    );
    expect(screen.getByText('map')).toBeInTheDocument();
  });

  it('pages forward and back, disabling the buttons at the ends', async () => {
    const onPageChange = vi.fn();
    renderApp(
      <ResultsPanel
        items={items}
        place={place}
        view="list"
        page={2}
        totalPages={3}
        onPageChange={onPageChange}
      />,
    );
    expect(screen.getByText('Page 2 of 3')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Previous' }));
    await userEvent.click(screen.getByRole('button', { name: 'Next' }));
    expect(onPageChange).toHaveBeenNthCalledWith(1, 1);
    expect(onPageChange).toHaveBeenNthCalledWith(2, 3);
  });

  it('disables Previous on the first page and Next on the last', () => {
    const { unmount } = renderApp(
      <ResultsPanel
        items={items}
        place={place}
        view="list"
        page={1}
        totalPages={2}
        onPageChange={vi.fn()}
      />,
    );
    expect(screen.getByRole('button', { name: 'Previous' })).toBeDisabled();
    unmount();
    renderApp(
      <ResultsPanel
        items={items}
        place={place}
        view="list"
        page={2}
        totalPages={2}
        onPageChange={vi.fn()}
      />,
    );
    expect(screen.getByRole('button', { name: 'Next' })).toBeDisabled();
  });
});
