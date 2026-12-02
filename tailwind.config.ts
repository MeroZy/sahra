import type { Config } from 'tailwindcss';

const config: Config = {
  content: [
    './src/pages/**/*.{js,ts,jsx,tsx,mdx}',
    './src/components/**/*.{js,ts,jsx,tsx,mdx}',
    './src/app/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      colors: {
        espresso: {
          950: '#130A10',
          900: '#1E1019',
          800: '#2A1622',
          700: '#381E2E',
        },
        cream: {
          100: '#FDF4F5',
          200: '#ECDADF',
          400: '#C9AEB7',
          600: '#8E6F7B',
        },
        roseGold: {
          300: '#FBBCC9',
          400: '#F28CA4',
          500: '#E26C89',
          600: '#B84B68',
        },
        velvetGold: {
          300: '#FCE0B2',
          400: '#F4C584',
          500: '#D99E57',
        },
      },
      fontFamily: {
        sans: ['var(--font-cairo)', 'var(--font-plex)', 'sans-serif'],
        body: ['var(--font-plex)', 'var(--font-cairo)', 'sans-serif'],
        poetic: ['var(--font-amiri)', 'var(--font-cairo)', 'serif'],
        display: ['var(--font-playfair)', 'var(--font-amiri)', 'serif'],
      },
      boxShadow: {
        lounge: '0 24px 60px -18px rgba(8, 2, 6, 0.78)',
        glowRose: '0 0 40px -8px rgba(242, 140, 164, 0.35)',
        glowGold: '0 0 36px -8px rgba(244, 197, 132, 0.32)',
      },
      borderRadius: {
        '2xl': '1.25rem',
        '3xl': '1.75rem',
      },
    },
  },
  plugins: [],
};

export default config;
