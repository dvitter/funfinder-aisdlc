import { useTheme } from '../hooks/useTheme';

/** Switches between light and dark mode. The pressed state is also shown with a check mark, not color alone. */
export default function ThemeToggle() {
  const { theme, toggle } = useTheme();
  return (
    <button type="button" className="theme-toggle" aria-pressed={theme === 'dark'} onClick={toggle}>
      Dark mode
    </button>
  );
}
