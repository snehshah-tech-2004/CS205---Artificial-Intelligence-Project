import { dayNumber, parseDate, toKey } from './analytics'

const num = (value) => (Number.isFinite(Number(value)) ? Number(value) : 0)
const avg = (list) => list.reduce((sum, value) => sum + value, 0) / list.length

// PRIVACY: this summary contains only daily numbers and activity-tag ids.
// Journal notes (entry.note) are never read here and must never be added.
export function buildSummary(
  { moodEntries, sleepEntries, waterEntries, exerciseEntries, mealEntries, waterGoal },
  days = 30
) {
  const todayNum = dayNumber(toKey(new Date()))
  const byDay = {}

  const add = (entries, apply) => {
    entries.forEach((entry) => {
      if (typeof entry.date !== 'string') return
      const key = toKey(parseDate(entry.date))
      const age = todayNum - dayNumber(key)
      if (!Number.isFinite(age) || age < 0 || age >= days) return
      byDay[key] = byDay[key] || { mood: [], sleep: [], quality: [], water: 0, exercise: 0, food: 0, tags: new Set() }
      apply(byDay[key], entry)
    })
  }

  add(moodEntries, (d, e) => {
    if (Number.isFinite(e.mood)) d.mood.push(e.mood)
    if (Array.isArray(e.tags)) e.tags.forEach((tag) => d.tags.add(tag))
  })
  add(sleepEntries, (d, e) => {
    if (Number.isFinite(e.hours)) d.sleep.push(e.hours)
    if (Number.isFinite(e.quality)) d.quality.push(e.quality)
  })
  add(waterEntries, (d, e) => {
    d.water += num(e.ml)
  })
  add(exerciseEntries, (d, e) => {
    d.exercise += num(e.duration ?? e.minutes)
  })
  add(mealEntries, (d, e) => {
    d.food += num(e.calories)
  })

  const keys = Object.keys(byDay).sort()
  if (keys.length === 0) return null

  const lines = keys.map((key) => {
    const d = byDay[key]
    const parts = []
    if (d.mood.length) parts.push(`mood ${avg(d.mood).toFixed(1)}/5`)
    if (d.sleep.length) {
      parts.push(`sleep ${avg(d.sleep).toFixed(1)}h${d.quality.length ? ` (quality ${avg(d.quality).toFixed(1)}/5)` : ''}`)
    }
    if (d.water) parts.push(`water ${d.water}ml`)
    if (d.exercise) parts.push(`exercise ${d.exercise}min`)
    if (d.food) parts.push(`food ${d.food}kcal`)
    if (d.tags.size) parts.push(`activities ${[...d.tags].join('/')}`)
    return `${key}: ${parts.join(', ') || 'no data'}`
  })

  return `Days with data: ${keys.length} of ${days}. Daily water goal: ${waterGoal} ml.\n${lines.join('\n')}`
}