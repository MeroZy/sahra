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
          950: 'rgb(var(--rgb-espresso-950) / <alpha-value>)',
          900: 'rgb(var(--rgb-espresso-900) / <alpha-value>)',
          800: 'rgb(var(--rgb-espresso-800) / <alpha-value>)',
          700: 'rgb(var(--rgb-espresso-700) / <alpha-value>)',
        },
        cream: {
          100: 'rgb(var(--rgb-cream-100) / <alpha-value>)',
          200: 'rgb(var(--rgb-cream-200) / <alpha-value>)',
          400: 'rgb(var(--rgb-cream-400) / <alpha-value>)',
          600: 'rgb(var(--rgb-cream-600) / <alpha-value>)',
        },
        roseGold: {
          300: 'rgb(var(--rgb-rose-300) / <alpha-value>)',
          400: 'rgb(var(--rgb-rose-400) / <alpha-value>)',
          500: 'rgb(var(--rgb-rose-500) / <alpha-value>)',
          600: 'rgb(var(--rgb-rose-600) / <alpha-value>)',
        },
        velvetGold: {
          300: 'rgb(var(--rgb-gold-300) / <alpha-value>)',
          400: 'rgb(var(--rgb-gold-400) / <alpha-value>)',
          500: 'rgb(var(--rgb-gold-500) / <alpha-value>)',
        },
      },
      fontFamily: {
        sans: ['var(--font-cairo)', 'var(--font-plex)', 'sans-serif'],
        body: ['var(--font-plex)', 'var(--font-cairo)', 'sans-serif'],
        poetic: ['var(--font-amiri)', 'var(--font-cairo)', 'serif'],
        display: ['var(--font-playfair)', 'var(--font-amiri)', 'serif'],
      },
      boxShadow: {
        lounge: '0 22px 55px -18px rgba(18, 5, 13, 0.55)',
        glowRose: '0 0 36px -6px rgba(244, 146, 170, 0.36)',
        glowGold: '0 0 34px -6px rgba(246, 202, 138, 0.34)',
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
