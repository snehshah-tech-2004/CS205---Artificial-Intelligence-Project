export const MOOD_COLORS = { 1: '#ef4444', 2: '#f97316', 3: '#eab308', 4: '#84cc16', 5: '#22c55e' }

export function moodColor(average) {
  return MOOD_COLORS[Math.min(5, Math.max(1, Math.round(average)))]
}