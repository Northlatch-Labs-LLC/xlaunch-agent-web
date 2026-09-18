/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}"],
  theme: {
    extend: {
      fontFamily: {
        sans: ['JetBrains Mono', 'ui-monospace', 'monospace'],
        mono: ['JetBrains Mono', 'ui-monospace', 'monospace'],
        display: ['Space Mono', 'JetBrains Mono', 'monospace'],
      },
      colors: {
        void: {
          950: '#050706',
          900: '#0A0D0C',
          850: '#0D1210',
          800: '#101613',
          700: '#151D19',
          600: '#1D2823',
          500: '#26352E',
        },
        neon: {
          300: '#6DFFC0',
          400: '#42F59B',
          500: '#26E585',
          600: '#1EC26E',
          700: '#179B57',
        },
        amber: {
          300: '#FFD08A',
          400: '#FFC36B',
          500: '#FFAE4D',
          600: '#E8932F',
          700: '#C1771E',
        },
        danger: {
          400: '#FF8A8A',
          500: '#FF5C5C',
        },
        fog: {
          100: '#E8EFEA',
          200: '#CDD8D0',
          300: '#A9B8AE',
          400: '#85958B',
          500: '#66766C',
          600: '#4C5A52',
        },
      },
    },
  },
  plugins: [],
};