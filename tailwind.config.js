/** @type {import('tailwindcss').Config} */
const c = (nom) => `rgb(var(--c-${nom}) / <alpha-value>)`;
export default {
  darkMode: 'class',
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        fond: c('fond'), carte: c('carte'), texte: c('texte'), encre: c('encre'), 'sur-encre': c('sur-encre'),
        accent: c('accent'), bouton: c('bouton'), 'bouton-texte': c('bouton-texte'), volt: c('volt'),
        secondaire: c('secondaire'), danger: c('danger'), succes: c('succes'), alerte: c('alerte'),
      },
      fontFamily: {
        titre: ['"Barlow Condensed"', '"Arial Narrow"', 'system-ui', 'sans-serif'],
        texte: ['"Inter Variable"', 'system-ui', 'sans-serif'],
      },
      borderRadius: { forma: '16px' },
      transitionDuration: { 200: '200ms' },
    },
  },
  plugins: [],
};
