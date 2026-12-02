export const MOOD_EMOJI = { 1: '😞', 2: '😕', 3: '😐', 4: '🙂', 5: '😄' }

export function moodEmoji(average) {
  return MOOD_EMOJI[Math.min(5, Math.max(1, Math.round(average)))]
}