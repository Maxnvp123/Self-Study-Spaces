/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: [
          'Inter',
          '-apple-system',
          'BlinkMacSystemFont',
          '"Segoe UI"',
          'Roboto',
          'sans-serif',
        ],
      },
      colors: {
        su: {
          red: '#D61F2C',
          redHover: '#B91C1C',
          blush: '#FFF1F2',
          canvas: '#FAFAFA',
          slate: '#1F2937',
          border: '#F1F5F9',
          darkCanvas: '#141517',
          darkCard: '#1E2024',
          coral: '#FB7185',
          coralStrong: '#F43F5E',
          darkText: '#F3F4F6',
        },
      },
      boxShadow: {
        soft: '0 2px 12px -2px rgba(15, 23, 42, 0.05), 0 1px 4px -1px rgba(15, 23, 42, 0.03)',
        'soft-lg': '0 10px 30px -6px rgba(15, 23, 42, 0.08), 0 4px 12px -4px rgba(15, 23, 42, 0.04)',
        'soft-dark': '0 4px 20px -2px rgba(0, 0, 0, 0.35)',
      },
    },
  },
  plugins: [],
};
