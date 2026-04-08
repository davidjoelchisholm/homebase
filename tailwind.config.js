/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx,ts,tsx}'],
  theme: {
    extend: {
      colors: {
        'household-green': '#16a34a',
        'personal-green': '#86efac',
        'incomplete': '#f3f4f6',
      },
    },
  },
  plugins: [],
}
