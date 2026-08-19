/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        'kano-bg': '#E8E2D8',
        'kano-card': '#F5E3CC',
        'kano-lavender': '#C5BDE8',
        'kano-blue-dark': '#1B2B4B',
        'kano-blue-light': '#49679E',
      },
      fontFamily: {
        title: ['"Playfair Display"', 'serif'],
        body: ['"Manrope"', 'sans-serif'],
        mono: ['"DM Mono"', 'monospace'],
      },
    },
  },
  plugins: [],
};
