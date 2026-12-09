module.exports = {
  content: ['./src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        cream: '#F1EFEA',
        ink: '#111111',
        gold: '#C8A93A',
        fmsp: { DEFAULT: '#1E4D2B', dark: '#12301B', mint: '#D9E4DE' },
      },
      fontFamily: {
        serif: ['"Playfair Display Variable"', 'Georgia', 'serif'],
        sans: ['"Jost Variable"', 'system-ui', 'sans-serif'],
      },
    },
  },
  plugins: [],
};
