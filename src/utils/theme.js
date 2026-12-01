const KEY = 'accentTheme'

export const THEMES = [
  { id: 'indigo', label: 'Indigo', swatch: '#6366f1' },
  { id: 'violet', label: 'Violet', swatch: '#8b5cf6' },
  { id: 'rose', label: 'Rose', swatch: '#f43f5e' },
  { id: 'blue', label: 'Blue', swatch: '#3b82f6' },
  { id: 'emerald', label: 'Emerald', swatch: '#10b981' },
]

export function getSavedAccent() {
  const saved = localStorage.getItem(KEY)
  return THEMES.some((theme) => theme.id === saved) ? saved : 'indigo'
}

export function applyAccent(id) {
  document.documentElement.dataset.theme = id
  localStorage.setItem(KEY, id)
}

applyAccent(getSavedAccent())