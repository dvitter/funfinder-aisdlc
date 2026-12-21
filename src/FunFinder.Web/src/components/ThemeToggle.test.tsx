import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it } from 'vitest';
import { ThemeProvider } from '../hooks/useTheme';
import ThemeToggle from './ThemeToggle';

beforeEach(() => localStorage.clear());

const setup = () =>
  render(
    <ThemeProvider>
      <ThemeToggle />
    </ThemeProvider>,
  );

describe('ThemeToggle', () => {
  it('has an accessible name and starts not pressed', () => {
    setup();
    expect(screen.getByRole('button', { name: 'Dark mode', pressed: false })).toBeInTheDocument();
  });

  it('switches the mode when clicked and back again', async () => {
    setup();
    const button = screen.getByRole('button', { name: 'Dark mode' });
    await userEvent.click(button);
    expect(button).toHaveAttribute('aria-pressed', 'true');
    expect(document.documentElement.dataset.theme).toBe('dark');
    await userEvent.click(button);
    expect(button).toHaveAttribute('aria-pressed', 'false');
    expect(document.documentElement.dataset.theme).toBe('light');
  });

  it('can be operated from the keyboard', async () => {
    setup();
    await userEvent.tab();
    expect(screen.getByRole('button', { name: 'Dark mode' })).toHaveFocus();
    await userEvent.keyboard('{Enter}');
    expect(document.documentElement.dataset.theme).toBe('dark');
    await userEvent.keyboard(' ');
    expect(document.documentElement.dataset.theme).toBe('light');
  });

  it('shows a saved dark mode as pressed', () => {
    localStorage.setItem('funfinder.theme.v1', 'dark');
    setup();
    expect(screen.getByRole('button', { name: 'Dark mode', pressed: true })).toBeInTheDocument();
  });
});
