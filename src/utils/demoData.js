import { TAGS } from './tags'

// Deterministic 90-day demo profile for Judge Mode. Every entry carries demo: true
// so it can be removed again without touching real data.
// The patterns are baked in on purpose: sleep, exercise, weekends, friends and
// outdoors lift mood; work days lower it; yesterday's mood carries over.

const pad = (n) => String(n).padStart(2, '0')
const clamp = (value, min, max) => Math.min(max, Math.max(min, value))
const round1 = (value) => Math.round(value * 10) / 10

function rng(seed) {
  let a = seed >>> 0
  return () => {
    a += 0x6d2b79f5
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

function gauss(r) {
  let u = 0
  let v = 0
  while (u === 0) u = r()
  while (v === 0) v = r()
  return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v)
}

const fmtDate = (d) => `${d.getMonth() + 1}/${d.getDate()}/${d.getFullYear()}`
const fmtTime = (h, m) => `${h % 12 || 12}:${pad(m)} ${h >= 12 ? 'PM' : 'AM'}`
const fmtClock = (minutes) => {
  const m = ((minutes % 1440) + 1440) % 1440
  return `${pad(Math.floor(m / 60))}:${pad(m % 60)}`
}

const TAG_EFFECT = {
  work: -0.2, study: -0.05, family: 0.15, friends: 0.3, love: 0.3, exercise: 0.1,
  outdoors: 0.25, relax: 0.12, hobbies: 0.15, music: 0.1, food: 0.05, travel: 0.2,
}

const NOTES = {
  low: ['Rough day, felt drained.', 'Tired and a bit stressed today.', 'Hard to focus, need an early night.'],
  mid: ['Pretty average day.', 'Got things done, nothing special.', 'Okay overall, a little tired.'],
  high: ['Great day, felt energised.', 'Really enjoyed the evening.', 'Productive and relaxed today.'],
}

const EXERCISES = ['Running', 'Walking', 'Cycling', 'Gym', 'Yoga', 'Swimming']
const MEALS = {
  Breakfast: { base: 420, names: ['Oats and fruit', 'Eggs on toast', 'Poha', 'Yoghurt bowl'] },
  Lunch: { base: 650, names: ['Dal rice', 'Chicken wrap', 'Veg thali', 'Pasta salad'] },
  Dinner: { base: 700, names: ['Paneer and roti', 'Stir fry', 'Khichdi', 'Grilled fish'] },
  Snack: { base: 180, names: ['Fruit', 'Nuts', 'Biscuits', 'Chai and toast'] },
}

function pickTags(r, weekend, trained) {
  const pool = TAGS.map((tag) => tag.id).filter((id) => (weekend ? id !== 'work' : id !== 'travel'))
  const chosen = new Set()
  if (trained && r() < 0.7) chosen.add('exercise')
  if (!weekend && r() < 0.75) chosen.add('work')
  const extra = 1 + Math.floor(r() * 2)
  for (let i = 0; i < extra; i += 1) chosen.add(pool[Math.floor(r() * pool.length)])
  return [...chosen].slice(0, 4)
}

// skipDates: Set of 'M/D/YYYY' strings that already hold real data (no demo is generated for them).
export function generateDemoData({ days = 90, skipDates = new Set(), seed = 205 } = {}) {
  const r = rng(seed)
  const out = { moodEntries: [], sleepEntries: [], waterEntries: [], exerciseEntries: [], mealEntries: [] }
  let counter = 0

  const make = (day, hour, minute, extra) => {
    const at = new Date(day.getFullYear(), day.getMonth(), day.getDate(), hour, minute)
    return {
      id: at.getTime() + counter++,
      timestamp: at.toISOString(),
      date: fmtDate(day),
      time: fmtTime(hour, minute),
      demo: true,
      ...extra,
    }
  }

  const today = new Date()
  today.setHours(0, 0, 0, 0)
  let prev = 3.2

  for (let offset = days; offset >= 1; offset -= 1) {
    const day = new Date(today)
    day.setDate(today.getDate() - offset)
    const weekend = day.getDay() === 0 || day.getDay() === 6

    const sleep = clamp(round1(7 + gauss(r) * 0.9 + (weekend ? 0.5 : 0)), 4.5, 9.5)
    const trained = r() < (weekend ? 0.55 : 0.4)
    const minutes = trained ? 20 + Math.floor(r() * 45) : 0
    const water = Math.round(clamp(1500 + gauss(r) * 450 + (trained ? 300 : 0), 500, 3200) / 50) * 50
    const tags = pickTags(r, weekend, trained)
    const tagEffect = tags.reduce((sum, id) => sum + (TAG_EFFECT[id] || 0), 0)

    const mood = clamp(
      3.1 + 0.38 * (sleep - 7) + (trained ? 0.45 : 0) + (weekend ? 0.2 : 0) + 0.0003 * (water - 1800) +
        0.28 * (prev - 3) + tagEffect + gauss(r) * 0.4,
      1,
      5
    )
    prev = mood

    if (skipDates.has(fmtDate(day))) continue

    // Mood: one main evening entry, sometimes a lunchtime one.
    const main = Math.round(mood)
    const level = main <= 2 ? 'low' : main === 3 ? 'mid' : 'high'
    const note = r() < 0.35 ? NOTES[level][Math.floor(r() * 3)] : ''
    out.moodEntries.push(make(day, 20 + Math.floor(r() * 2), Math.floor(r() * 60), { mood: main, note, tags }))
    if (r() < 0.45) {
      out.moodEntries.push(
        make(day, 12 + Math.floor(r() * 2), Math.floor(r() * 60), {
          mood: clamp(Math.round(mood + gauss(r) * 0.6), 1, 5),
          note: '',
          tags: [],
        })
      )
    }

    // Sleep, logged on the wake-up day.
    const wakeHour = 6 + Math.floor(r() * 3)
    const wakeMinute = Math.floor(r() * 60)
    const wakeTotal = wakeHour * 60 + wakeMinute
    out.sleepEntries.push(
      make(day, wakeHour, wakeMinute, {
        bedtime: fmtClock(wakeTotal - Math.round(sleep * 60)),
        wakeTime: fmtClock(wakeTotal),
        hours: sleep,
        quality: clamp(Math.round(2.6 + 0.5 * (sleep - 7) + gauss(r) * 0.6), 1, 5),
      })
    )

    // Water, split over the day.
    const parts = 4 + Math.floor(r() * 3)
    const each = Math.max(50, Math.round(water / parts / 50) * 50)
    let left = water
    for (let i = 0; i < parts && left >= 50; i += 1) {
      const ml = i === parts - 1 ? left : Math.min(each, left)
      out.waterEntries.push(make(day, 8 + i * 2, Math.floor(r() * 60), { ml }))
      left -= ml
    }

    if (trained) {
      out.exerciseEntries.push(
        make(day, 17 + Math.floor(r() * 3), Math.floor(r() * 60), {
          type: EXERCISES[Math.floor(r() * EXERCISES.length)],
          duration: minutes,
          calories: Math.round(minutes * (5 + r() * 5)),
          notes: '',
        })
      )
    }

    const mealTimes = { Breakfast: [8, 0], Lunch: [13, 0], Dinner: [19, 30], Snack: [16, 30] }
    Object.keys(MEALS).forEach((mealType) => {
      if (mealType === 'Snack' && r() > 0.6) return
      const spec = MEALS[mealType]
      const [h, m] = mealTimes[mealType]
      out.mealEntries.push(
        make(day, h, m, {
          mealType,
          name: spec.names[Math.floor(r() * spec.names.length)],
          calories: Math.max(60, Math.round((spec.base + gauss(r) * spec.base * 0.15) / 10) * 10),
        })
      )
    })
  }

  return out
}

export const isDemo = (entry) => Boolean(entry && entry.demo)
export const withoutDemo = (list) => list.filter((entry) => !isDemo(entry))