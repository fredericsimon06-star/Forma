/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        fond: 'rgb(var(--c-fond) / <alpha-value>)', carte: 'rgb(var(--c-carte) / <alpha-value>)',
        texte: 'rgb(var(--c-texte) / <alpha-value>)', accent: 'rgb(var(--c-accent) / <alpha-value>)',
        secondaire: 'rgb(var(--c-secondaire) / <alpha-value>)', succes: 'rgb(var(--c-succes) / <alpha-value>)',
        alerte: 'rgb(var(--c-alerte) / <alpha-value>)',
      },
      fontFamily: { titre: ['"Manrope Variable"', 'system-ui', 'sans-serif'], texte: ['"Inter Variable"', 'system-ui', 'sans-serif'] },
      borderRadius: { forma: '16px' },
      transitionDuration: { 200: '200ms' },
    },
  },
  plugins: [],
};
