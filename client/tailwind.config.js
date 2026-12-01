/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        brand: {
          50: '#effaf8', 100: '#d7f2ec', 200: '#b0e4d9', 300: '#7fcfc0', 400: '#4fb3a3',
          500: '#33978a', 600: '#267a70', 700: '#22625b', 800: '#1f4f4a', 900: '#1c423e',
        },
        cream: '#fffbeb',
      },
      fontFamily: { sans: ['Inter', 'ui-sans-serif', 'system-ui', 'Segoe UI', 'Roboto', 'sans-serif'] },
    },
  },
  plugins: [],
};
