module.exports = {
  darkMode: 'class',
  content: ['./src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        cream: 'rgb(var(--cream) / <alpha-value>)',
        ink: 'rgb(var(--ink) / <alpha-value>)',
        surface: 'rgb(var(--surface) / <alpha-value>)',
        'on-ink': 'rgb(var(--on-ink) / <alpha-value>)',
        gold: 'rgb(var(--gold) / <alpha-value>)',
        // « fmsp » = rouge de la marque (nom conservé pour ne rien casser)
        fmsp: { DEFAULT: 'rgb(var(--fmsp) / <alpha-value>)', dark: '#5E0A14', mint: '#F3DADD' },
      },
      fontFamily: {
        serif: ['"Playfair Display Variable"', 'Georgia', 'serif'],
        sans: ['"Jost Variable"', 'system-ui', 'sans-serif'],
      },
    },
  },
  plugins: [],
};
