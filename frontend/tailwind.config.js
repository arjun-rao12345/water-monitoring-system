/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        navy: {
          50: '#f0f4f9',
          100: '#e1e9f2',
          200: '#c5d4e6',
          300: '#9bb7d4',
          400: '#6d94bf',
          500: '#4d75aa',
          600: '#3a5c8e',
          700: '#2f4973',
          800: '#1e304f',
          850: '#15243d',
          900: '#0f1b2f',
          950: '#0a1220',
        },
        aqua: {
          50: '#f0fbfa',
          100: '#dbf6f4',
          200: '#b8eeea',
          300: '#83e0da',
          400: '#45cbc2',
          500: '#14b3a8',
          600: '#0e9087',
          700: '#0f726c',
          800: '#115b57',
          900: '#134c49',
          950: '#052927',
        },
      },
      fontFamily: {
        sans: ['Inter', '-apple-system', 'BlinkMacSystemFont', 'Segoe UI', 'Roboto', 'Helvetica Neue', 'Arial', 'sans-serif'],
      },
      boxShadow: {
        'card': '0 4px 20px -2px rgba(15, 27, 47, 0.05), 0 2px 6px -1px rgba(15, 27, 47, 0.03)',
        'card-hover': '0 10px 25px -5px rgba(15, 27, 47, 0.08), 0 8px 10px -6px rgba(15, 27, 47, 0.04)',
        'subtle': '0 1px 3px 0 rgba(15, 27, 47, 0.05)',
      },
    },
  },
  plugins: [],
}
