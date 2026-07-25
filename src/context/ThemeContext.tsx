import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';

// ============================================================
// Theme System — 7 premium themes cycled by a single button.
// Midnight → Emerald → Galaxy → Crimson → Ocean → Carbon → Glass
// Persists to localStorage, restores on reload.
// Applies CSS variables on <html> so all components update.
// ============================================================

export type ThemeName =
  | 'midnight'
  | 'emerald'
  | 'galaxy'
  | 'crimson'
  | 'ocean'
  | 'carbon'
  | 'glass';

export const THEMES: ThemeName[] = [
  'midnight',
  'emerald',
  'galaxy',
  'crimson',
  'ocean',
  'carbon',
  'glass',
];

export const THEME_LABELS: Record<ThemeName, string> = {
  midnight: 'Midnight Blue',
  emerald: 'Emerald Green',
  galaxy: 'Purple Galaxy',
  crimson: 'Crimson Red',
  ocean: 'Ocean Breeze',
  carbon: 'Dark Carbon',
  glass: 'Glassmorphism',
};

const STORAGE_KEY = 'hps-theme';

interface ThemeContextValue {
  theme: ThemeName;
  setTheme: (t: ThemeName) => void;
  cycle: () => void;
}

const ThemeContext = createContext<ThemeContextValue | null>(null);

export function useTheme() {
  const ctx = useContext(ThemeContext);
  if (!ctx) throw new Error('useTheme must be used within ThemeProvider');
  return ctx;
}

/**
 * CSS variable definitions for each theme.
 * Every component reads these via var(--hps-*) or Tailwind
 * utility classes backed by them.
 */
const THEME_VARS: Record<ThemeName, string> = {
  // ── Midnight Blue ──────────────────────────────────────
  // Deep navy surface, royal blue accents, cyan highlights
  midnight: `
    --hps-bg: #060d1f;
    --hps-surface: #0c1830;
    --hps-surface-2: #081225;
    --hps-border: #1e3a5f;
    --hps-text: #e2e8f0;
    --hps-text-muted: #94a3b8;
    --hps-text-dim: #475569;
    --hps-primary: #3b82f6;
    --hps-primary-rgb: 59,130,246;
    --hps-success: #06b6d4;
    --hps-danger: #f43f5e;
    --hps-input-bg: #050b1a;
    --hps-input-border: #1e3a5f;
    --hps-shadow: rgba(0,0,0,0.5);
    --hps-ambient-1: rgba(59,130,246,0.12);
    --hps-ambient-2: rgba(6,182,212,0.08);
    --hps-overlay: rgba(5,11,26,0.85);
  `,
  // ── Emerald Green ──────────────────────────────────────
  // Dark green base, emerald accents, mint highlights
  emerald: `
    --hps-bg: #04140e;
    --hps-surface: #0a2018;
    --hps-surface-2: #061712;
    --hps-border: #1a3d2e;
    --hps-text: #d1fae5;
    --hps-text-muted: #6ee7b7;
    --hps-text-dim: #4b9b7a;
    --hps-primary: #10b981;
    --hps-primary-rgb: 16,185,129;
    --hps-success: #34d399;
    --hps-danger: #fb7185;
    --hps-input-bg: #03100b;
    --hps-input-border: #1a3d2e;
    --hps-shadow: rgba(0,0,0,0.5);
    --hps-ambient-1: rgba(16,185,129,0.12);
    --hps-ambient-2: rgba(52,211,153,0.08);
    --hps-overlay: rgba(4,20,14,0.85);
  `,
  // ── Purple Galaxy ──────────────────────────────────────
  // Deep indigo base, purple accents, neon violet glow
  galaxy: `
    --hps-bg: #0c0420;
    --hps-surface: #140a2e;
    --hps-surface-2: #0f0725;
    --hps-border: #2d1b54;
    --hps-text: #e9d5ff;
    --hps-text-muted: #c084fc;
    --hps-text-dim: #7c5ba6;
    --hps-primary: #a855f7;
    --hps-primary-rgb: 168,85,247;
    --hps-success: #22d3ee;
    --hps-danger: #fb7185;
    --hps-input-bg: #0a031c;
    --hps-input-border: #2d1b54;
    --hps-shadow: rgba(0,0,0,0.5);
    --hps-ambient-1: rgba(168,85,247,0.14);
    --hps-ambient-2: rgba(34,211,238,0.08);
    --hps-overlay: rgba(12,4,32,0.85);
  `,
  // ── Crimson Red ────────────────────────────────────────
  // Dark red base, crimson accents, orange highlights
  crimson: `
    --hps-bg: #1a0606;
    --hps-surface: #2a0e0e;
    --hps-surface-2: #1f0808;
    --hps-border: #4a1a1a;
    --hps-text: #fee2e2;
    --hps-text-muted: #fca5a5;
    --hps-text-dim: #9b5454;
    --hps-primary: #ef4444;
    --hps-primary-rgb: 239,68,68;
    --hps-success: #fb923c;
    --hps-danger: #f43f5e;
    --hps-input-bg: #140404;
    --hps-input-border: #4a1a1a;
    --hps-shadow: rgba(0,0,0,0.5);
    --hps-ambient-1: rgba(239,68,68,0.12);
    --hps-ambient-2: rgba(251,146,60,0.08);
    --hps-overlay: rgba(26,6,6,0.85);
  `,
  // ── Ocean Breeze ───────────────────────────────────────
  // Light sky-blue surface, aqua accents, white backgrounds
  ocean: `
    --hps-bg: #eff6ff;
    --hps-surface: #ffffff;
    --hps-surface-2: #e0f2fe;
    --hps-border: #bae6fd;
    --hps-text: #0c4a6e;
    --hps-text-muted: #0369a1;
    --hps-text-dim: #7dd3fc;
    --hps-primary: #0ea5e9;
    --hps-primary-rgb: 14,165,233;
    --hps-success: #14b8a6;
    --hps-danger: #ef4444;
    --hps-input-bg: #ffffff;
    --hps-input-border: #bae6fd;
    --hps-shadow: rgba(14,165,233,0.12);
    --hps-ambient-1: rgba(14,165,233,0.08);
    --hps-ambient-2: rgba(20,184,166,0.06);
    --hps-overlay: rgba(239,246,255,0.88);
  `,
  // ── Dark Carbon ────────────────────────────────────────
  // Pure black base, graphite surfaces, electric blue accents
  carbon: `
    --hps-bg: #000000;
    --hps-surface: #161616;
    --hps-surface-2: #0d0d0d;
    --hps-border: #2a2a2a;
    --hps-text: #f5f5f5;
    --hps-text-muted: #a3a3a3;
    --hps-text-dim: #525252;
    --hps-primary: #2563eb;
    --hps-primary-rgb: 37,99,235;
    --hps-success: #22c55e;
    --hps-danger: #ef4444;
    --hps-input-bg: #0a0a0a;
    --hps-input-border: #2a2a2a;
    --hps-shadow: rgba(0,0,0,0.6);
    --hps-ambient-1: rgba(37,99,235,0.1);
    --hps-ambient-2: rgba(34,197,94,0.06);
    --hps-overlay: rgba(0,0,0,0.85);
  `,
  // ── Glassmorphism Premium ──────────────────────────────
  // Frosted glass surfaces, soft blur, modern shadows
  glass: `
    --hps-bg: #0f172a;
    --hps-surface: rgba(255,255,255,0.06);
    --hps-surface-2: rgba(255,255,255,0.03);
    --hps-border: rgba(255,255,255,0.12);
    --hps-text: #f8fafc;
    --hps-text-muted: #cbd5e1;
    --hps-text-dim: #64748b;
    --hps-primary: #6366f1;
    --hps-primary-rgb: 99,102,241;
    --hps-success: #2dd4bf;
    --hps-danger: #f43f5e;
    --hps-input-bg: rgba(255,255,255,0.04);
    --hps-input-border: rgba(255,255,255,0.12);
    --hps-shadow: rgba(0,0,0,0.3);
    --hps-ambient-1: rgba(99,102,241,0.15);
    --hps-ambient-2: rgba(45,212,191,0.08);
    --hps-overlay: rgba(15,23,42,0.7);
  `,
};

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [theme, setThemeState] = useState<ThemeName>('midnight');

  // Restore from localStorage on mount
  useEffect(() => {
    const saved = localStorage.getItem(STORAGE_KEY) as ThemeName | null;
    if (saved && THEMES.includes(saved)) {
      setThemeState(saved);
    }
  }, []);

  // Apply CSS variables whenever theme changes
  useEffect(() => {
    const root = document.documentElement;
    root.setAttribute('data-hps-theme', theme);
    root.style.cssText = THEME_VARS[theme];
    localStorage.setItem(STORAGE_KEY, theme);
  }, [theme]);

  function setTheme(t: ThemeName) {
    setThemeState(t);
  }

  function cycle() {
    setThemeState((prev) => {
      const idx = THEMES.indexOf(prev);
      return THEMES[(idx + 1) % THEMES.length];
    });
  }

  return (
    <ThemeContext.Provider value={{ theme, setTheme, cycle }}>
      {children}
    </ThemeContext.Provider>
  );
}
