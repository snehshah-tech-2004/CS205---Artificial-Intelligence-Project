// Keeps the browser / installed-app title bar in step with light and dark mode,
// so it is white (or near-black) instead of a fixed purple bar.
const LIGHT = '#ffffff'
const DARK = '#111827'

function sync() {
  const dark = document.documentElement.classList.contains('dark')
  document.querySelectorAll('meta[name="theme-color"]').forEach((meta) => {
    meta.setAttribute('content', dark ? DARK : LIGHT)
  })
}

sync()
new MutationObserver(sync).observe(document.documentElement, { attributes: true, attributeFilter: ['class'] })