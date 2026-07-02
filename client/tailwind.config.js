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
          dark: '#1a221b', // the dark green background
          light: '#f4f3f0', // the premium off-white background
          accent: '#475b4b', // secondary dark green
          gray: '#e8e6e1', // slightly darker off-white for cards
        }
      },
      fontFamily: {
        sans: ['Inter', 'sans-serif'],
      },
      borderRadius: {
        'xl': '1rem',
        '2xl': '1.5rem', // 24px as requested
        '3xl': '2rem',
      }
    },
  },
  plugins: [],
}
