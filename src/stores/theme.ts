import { create } from 'zustand';

export type Theme = 'clair' | 'sombre' | 'auto';
const CLE = 'forma.theme';

export function resoudreSombre(theme: Theme): boolean {
  return (
    theme === 'sombre' || (theme === 'auto' && window.matchMedia('(prefers-color-scheme: dark)').matches)
  );
}
export function appliquerTheme(theme: Theme): void {
  document.documentElement.classList.toggle('dark', resoudreSombre(theme));
}
function lire(): Theme {
  const v = localStorage.getItem(CLE);
  return v === 'clair' || v === 'sombre' ? v : 'auto';
}

interface ThemeState {
  theme: Theme;
  setTheme: (t: Theme) => void;
}
export const useTheme = create<ThemeState>((set) => ({
  theme: lire(),
  setTheme: (theme) => {
    localStorage.setItem(CLE, theme);
    appliquerTheme(theme);
    set({ theme });
  },
}));
