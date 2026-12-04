import { parseDate, toKey } from './analytics'

const sum = (list, field) => list.reduce((total, item) => total + (Number(item[field]) || 0), 0)

export const keyToDate = (key) => {
  const [year, month, day] = key.split('-').map(Number)
  return `${month}/${day}/${year}`
}

export const dateToKey = (date) => toKey(parseDate(date))

export function getDayData(health, date) {
  const { moodEntries, sleepEntries, waterEntries, exerciseEntries, mealEntries, doseLogs, medications } = health
  const on = (list) => list.filter((entry) => entry.date === date)

  const moods = on(moodEntries).slice().sort((a, b) => a.id - b.id)
  const valid = moods.filter((entry) => Number.isFinite(entry.mood))
  const sleep = on(sleepEntries)
  const water = on(waterEntries)
  const exercise = on(exerciseEntries)
  const meals = on(mealEntries)
  const doses = on(doseLogs).map((log) => ({
    ...log,
    name: medications.find((med) => med.id === log.medId)?.name || '',
  }))

  return {
    date,
    moods,
    avgMood: valid.length ? sum(valid, 'mood') / valid.length : null,
    sleep,
    sleepHours: sum(sleep, 'hours'),
    water,
    waterMl: sum(water, 'ml'),
    exercise,
    exerciseMinutes: sum(exercise, 'duration'),
    meals,
    calories: sum(meals, 'calories'),
    doses,
  }
}