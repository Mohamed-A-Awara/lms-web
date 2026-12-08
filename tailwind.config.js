/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        ink: {
          950: '#0B1210',
          900: '#111A17',
          700: '#33443E',
          500: '#5C6F68',
          400: '#7C8F88',
        },
        canvas: '#F7F7F4',
        line: '#E4E5DF',
        brand: {
          50: '#EDF6F2',
          100: '#D6EBE3',
          200: '#AFD8C9',
          400: '#4C9E86',
          600: '#1F6F5C',
          700: '#185848',
          900: '#0C2E26',
        },
        amber: {
          400: '#E8B04B',
          500: '#D99A2B',
        },
      },
      fontFamily: {
        sans: ['Inter', 'IBM Plex Sans Arabic', 'ui-sans-serif', 'system-ui', 'sans-serif'],
      },
      boxShadow: {
        card: '0 1px 2px rgba(11, 18, 16, 0.04), 0 8px 24px -12px rgba(11, 18, 16, 0.12)',
        lift: '0 2px 4px rgba(11, 18, 16, 0.05), 0 18px 40px -18px rgba(11, 18, 16, 0.22)',
      },
      borderRadius: {
        xl2: '1.25rem',
      },
    },
  },
  plugins: [],
};
