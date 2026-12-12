import type { Config } from 'tailwindcss';

const config: Config = {
  content: ['./app/**/*.{ts,tsx}', './components/**/*.{ts,tsx}', './lib/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        ink: '#0B0D12',
        card: '#141821',
        card2: '#1B2130',
        crimson: '#E50914',
        gold: '#D4AF37',
        muted: '#9AA3B2',
      },
      fontFamily: {
        sans: ['var(--font-tajawal)', 'system-ui', 'Segoe UI', 'sans-serif'],
      },
      boxShadow: {
        glow: '0 0 0 1px rgba(212,175,55,.18), 0 18px 50px -20px rgba(0,0,0,.9)',
        card: '0 10px 30px -12px rgba(0,0,0,.85)',
      },
      keyframes: {
        fadeUp: { '0%': { opacity: '0', transform: 'translateY(14px)' }, '100%': { opacity: '1', transform: 'translateY(0)' } },
        shimmer: { '100%': { transform: 'translateX(-100%)' } },
      },
      animation: {
        fadeUp: 'fadeUp .45s cubic-bezier(.22,.61,.36,1) both',
        shimmer: 'shimmer 1.6s infinite',
      },
    },
  },
  plugins: [],
};
export default config;
