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
    },
  },
  plugins: [],
}