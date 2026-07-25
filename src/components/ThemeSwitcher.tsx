import {
  Moon,
  Leaf,
  Sparkles,
  Flame,
  Waves,
  Hexagon,
  Layers,
} from 'lucide-react';
import { useTheme, type ThemeName } from '@/context/ThemeContext';

// ============================================================
// ThemeSwitcher — single button that cycles through 7 themes.
// Icon changes to match the current theme.
// ============================================================

const ICONS: Record<ThemeName, typeof Moon> = {
  midnight: Moon,
  emerald: Leaf,
  galaxy: Sparkles,
  crimson: Flame,
  ocean: Waves,
  carbon: Hexagon,
  glass: Layers,
};

export function ThemeSwitcher({ className = '' }: { className?: string }) {
  const { theme, cycle } = useTheme();
  const Icon = ICONS[theme];

  return (
    <button
      onClick={cycle}
      className={`flex h-9 w-9 items-center justify-center rounded-xl border border-[var(--hps-border)] bg-[var(--hps-surface-2)] text-[var(--hps-text-muted)] transition-all hover:scale-110 hover:border-[var(--hps-primary)] hover:text-[var(--hps-primary)] active:scale-95 ${className}`}
      aria-label="Switch theme"
      title={`Theme: click to switch`}
    >
      <Icon size={18} />
    </button>
  );
}
