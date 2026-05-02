/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        brand: {
          50:  '#f0f4ff',
          100: '#e0e9ff',
          200: '#c7d6fe',
          300: '#a5b8fc',
          400: '#8093f8',
          500: '#6270f1',
          600: '#4f55e5',
          700: '#4244ca',
          800: '#3738a3',
          900: '#323581',
        },
      },
    },
  },
  plugins: [],
}
