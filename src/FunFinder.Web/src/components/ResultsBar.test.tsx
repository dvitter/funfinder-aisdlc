import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import type { SearchResult } from '../api/client';
import ResultsBar from './ResultsBar';

const data = { items: [], page: 1, pageSize: 20, total: 12, truncated: false } as SearchResult;

describe('ResultsBar', () => {
  it('shows the count, preset and radius', () => {
    render(
      <ResultsBar data={data} preset="today" radiusMiles={25} view="list" onViewChange={vi.fn()} />,
    );
    expect(screen.getByText('12')).toBeInTheDocument();
    expect(screen.getByText('Today')).toBeInTheDocument();
    expect(screen.getByText('25 mi')).toBeInTheDocument();
  });

  it('marks a truncated total with a plus and shows loading without data', () => {
    const { rerender } = render(
      <ResultsBar
        data={{ ...data, truncated: true }}
        preset="now"
        radiusMiles={5}
        view="list"
        onViewChange={vi.fn()}
      />,
    );
    expect(screen.getByText('12+')).toBeInTheDocument();
    rerender(
      <ResultsBar
        data={undefined}
        preset="now"
        radiusMiles={5}
        view="list"
        onViewChange={vi.fn()}
      />,
    );
    expect(screen.getByText('Loading…')).toBeInTheDocument();
  });

  it('reports the chosen view and marks the current one as pressed', async () => {
    const onViewChange = vi.fn();
    render(
      <ResultsBar
        data={data}
        preset="now"
        radiusMiles={5}
        view="list"
        onViewChange={onViewChange}
      />,
    );
    expect(screen.getByRole('button', { name: /list/i })).toHaveAttribute('aria-pressed', 'true');
    await userEvent.click(screen.getByRole('button', { name: /map/i }));
    expect(onViewChange).toHaveBeenCalledWith('map');
  });
});
