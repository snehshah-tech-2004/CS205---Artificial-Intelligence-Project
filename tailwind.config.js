const shades = [50, 100, 200, 300, 400, 500, 600, 700, 800, 900, 950]

const accent = Object.fromEntries(
  shades.map((shade) => [shade, `rgb(var(--accent-${shade}) / <alpha-value>)`])
)

/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        indigo: accent,
      },
      fontFamily: {
        sans: [
          "'Plus Jakarta Sans'",
          "'Noto Sans Devanagari'",
          "'Noto Sans Gujarati'",
          'system-ui',
          'sans-serif',
        ],
      },
      borderRadius: {
        lg: '0.75rem',
      },
      boxShadow: {
        soft: '0 1px 2px rgb(16 24 40 / 0.04), 0 8px 24px -8px rgb(16 24 40 / 0.10)',
      },
      keyframes: {
        'fade-up': {
          '0%': { opacity: '0', transform: 'translateY(8px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
        pop: {
          '0%': { opacity: '0', transform: 'scale(0.96)' },
          '100%': { opacity: '1', transform: 'scale(1)' },
        },
        float: {
          '0%, 100%': { transform: 'translateY(0)' },
          '50%': { transform: 'translateY(-6px)' },
        },
        glow: {
          '0%, 100%': { opacity: '0.5', transform: 'scale(1)' },
          '50%': { opacity: '0.9', transform: 'scale(1.12)' },
        },
      },
      animation: {
        'fade-up': 'fade-up 0.35s ease-out both',
        pop: 'pop 0.15s ease-out both',
        float: 'float 3.2s ease-in-out infinite',
        glow: 'glow 3.2s ease-in-out infinite',
      },
    },
  },
  plugins: [],
}