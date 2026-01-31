/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      fontFamily: {
        'space': ['"Space Grotesk"', 'sans-serif'],
        'inter': ['"Inter"', 'sans-serif'],
      },
      colors: {
        'glass-bg': 'rgba(255, 255, 255, 0.1)',
        'glass-border': 'rgba(255, 255, 255, 0.2)',
        'aero-green': '#00FFA3',
        'aero-blue': '#00D1FF',
        'aero-orange': '#FFBE0B',
        'aero-red': '#FF006E',
        'dark-base': '#0a0a0a',
      },
      backdropBlur: {
        xs: '2px',
      }
    },
  },
  plugins: [],
}
