/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        barangay: {
          blue: '#0369A1',
          navy: '#0F172A',
          green: '#15803D',
          light: '#F8FAFC'
        }
      },
      fontFamily: {
        sans: ['Lato', 'ui-sans-serif', 'system-ui', 'sans-serif'],
        serif: ['EB Garamond', 'Georgia', 'serif']
      }
    }
  },
  plugins: []
};
