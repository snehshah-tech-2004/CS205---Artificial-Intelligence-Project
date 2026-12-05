import { getTodayFormatted } from './helpers'

const pad = (n) => String(n).padStart(2, '0')
const toMin = (value) => {
  const [h, m] = String(value).split(':').map(Number)
  return h * 60 + m
}
const fromMin = (min) => {
  const m = ((Math.round(min) % 1440) + 1440) % 1440
  return `${pad(Math.floor(m / 60))}:${pad(m % 60)}`
}

export const EXERCISE_TYPES = ['Running', 'Walking', 'Cycling', 'Gym', 'Yoga', 'Swimming', 'Other']
export const MEAL_TYPES = ['Breakfast', 'Lunch', 'Dinner', 'Snack']

export function calcSleepHours(bedtime, wake) {
  if (!/^\d{2}:\d{2}$/.test(bedtime) || !/^\d{2}:\d{2}$/.test(wake)) return 0
  return ((((toMin(wake) - toMin(bedtime)) % 1440) + 1440) % 1440) / 60
}

// Turns the validated API response into an editable draft for the review screen.
export function toDraft(data) {
  const draft = { mood: null, sleep: null, water: null, exercise: [], meals: [] }

  if (data.mood) {
    draft.mood = { on: true, value: data.mood.value, tags: data.mood.tags || [], note: data.mood.note || '' }
  }

  if (data.sleep) {
    const hours = data.sleep.hours
    let bedtime = data.sleep.bedtime
    let wake = data.sleep.wake
    if (!bedtime && !wake) {
      bedtime = '23:00'
      wake = fromMin(23 * 60 + hours * 60)
    } else if (!bedtime) {
      bedtime = fromMin(toMin(wake) - hours * 60)
    } else if (!wake) {
      wake = fromMin(toMin(bedtime) + hours * 60)
    }
    draft.sleep = { on: true, bedtime, wake, quality: data.sleep.quality || 3 }
  }

  if (data.waterMl) draft.water = { on: true, ml: data.waterMl }

  draft.exercise = (data.exercise || []).map((item) => ({
    on: true,
    type: item.type,
    duration: item.duration,
    calories: item.calories ?? 0,
  }))

  draft.meals = (data.meals || []).map((item) => ({
    on: true,
    mealType: item.mealType,
    name: item.name,
    calories: item.calories,
    estimated: Boolean(item.estimated),
  }))

  return draft
}

// Converts the (possibly edited) draft into entries in the exact shape the trackers use.
export function entriesFromDraft(draft) {
  const now = new Date()
  const base = Date.now()
  let counter = 0
  const stamp = () => ({
    id: base + counter++,
    timestamp: now.toISOString(),
    date: getTodayFormatted(),
    time: now.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' }),
  })

  const out = { mood: [], sleep: [], water: [], exercise: [], meals: [] }

  if (draft.mood?.on && draft.mood.value) {
    out.mood.push({
      ...stamp(),
      mood: draft.mood.value,
      note: String(draft.mood.note || '').trim().slice(0, 500),
      tags: draft.mood.tags || [],
    })
  }

  if (draft.sleep?.on) {
    const hours = calcSleepHours(draft.sleep.bedtime, draft.sleep.wake)
    if (hours > 0) {
      out.sleep.push({
        ...stamp(),
        bedtime: draft.sleep.bedtime,
        wakeTime: draft.sleep.wake,
        hours: Number(hours.toFixed(1)),
        quality: Number(draft.sleep.quality) || 3,
      })
    }
  }

  if (draft.water?.on && Number(draft.water.ml) > 0) {
    out.water.push({ ...stamp(), ml: Math.min(5000, Math.round(Number(draft.water.ml))) })
  }

  draft.exercise.forEach((item) => {
    const duration = Math.round(Number(item.duration))
    if (item.on && duration >= 1 && duration <= 600) {
      out.exercise.push({
        ...stamp(),
        type: item.type,
        duration,
        calories: Math.min(5000, Math.max(0, Math.round(Number(item.calories) || 0))),
        notes: '',
      })
    }
  })

  draft.meals.forEach((item) => {
    const calories = Math.round(Number(item.calories))
    const name = String(item.name || '').trim().slice(0, 60)
    if (item.on && name && calories >= 1 && calories <= 5000) {
      out.meals.push({ ...stamp(), mealType: item.mealType, name, calories })
    }
  })

  return out
}

export function countDraft(draft) {
  return Object.values(entriesFromDraft(draft)).reduce((sum, list) => sum + list.length, 0)
}