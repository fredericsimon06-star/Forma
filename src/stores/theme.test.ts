import { useTheme } from './theme';

describe('thème', () => {
  it('applique la classe sombre', () => {
    useTheme.getState().setTheme('sombre');
    expect(document.documentElement.classList.contains('dark')).toBe(true);
    useTheme.getState().setTheme('clair');
    expect(document.documentElement.classList.contains('dark')).toBe(false);
  });
});
