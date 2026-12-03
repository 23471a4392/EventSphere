/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        burgundy: {
          DEFAULT: '#641E35',
          50: '#FAF2F4',
          100: '#F2E0E5',
          200: '#E2BFC9',
          300: '#CB90A2',
          400: '#AC5C76',
          500: '#893450',
          600: '#641E35',
          700: '#51162A',
          800: '#3D1020',
          900: '#2A0A15',
        },
        gold: {
          DEFAULT: '#C9A66B',
          50: '#FBF8F1',
          100: '#F4ECDA',
          200: '#E8D5B3',
          300: '#DABB88',
          400: '#C9A66B',
          500: '#B08949',
          600: '#8E6B35',
          700: '#6C5027',
        },
        ivory: {
          DEFAULT: '#F7F1E8',
          50: '#FFFDF9',
          100: '#F7F1E8',
          200: '#EDE2D2',
          300: '#DFD0BA',
        },
        forest: {
          DEFAULT: '#28483B',
          50: '#EEF4F1',
          100: '#D6E4DD',
          500: '#35604E',
          600: '#28483B',
          700: '#1D352B',
        },
        charcoal: {
          DEFAULT: '#24201F',
          50: '#F5F4F4',
          200: '#D4D0CE',
          400: '#8E8684',
          500: '#665E5C',
          600: '#494341',
          700: '#342F2D',
          800: '#24201F',
          900: '#161312',
        },
        rose: {
          dusty: '#C98F98',
          light: '#F6E8EA',
        },
      },
      fontFamily: {
        serif: ['"Cormorant Garamond"', 'Georgia', '"Times New Roman"', 'serif'],
        sans: ['"Plus Jakarta Sans"', 'system-ui', '-apple-system', 'BlinkMacSystemFont', 'sans-serif'],
      },
      boxShadow: {
        luxury: '0 8px 30px -8px rgba(36, 32, 31, 0.08)',
        card: '0 2px 12px -2px rgba(36, 32, 31, 0.06)',
        elevated: '0 18px 45px -12px rgba(100, 30, 53, 0.14)',
      },
    },
  },
  plugins: [],
};
