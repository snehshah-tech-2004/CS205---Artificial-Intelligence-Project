import { useMemo } from 'react'
import { useHealthData } from '../context/HealthDataContext'
import { dailyAverages, parseDate, toKey } from './analytics'
import { TAGS } from './tags'

export const MIN_GROUP = 3

const avg = (list) => list.reduce((sum, value) => sum + value, 0) / list.length

export function dailySums(entries, field) {
  const sums = {}
  entries.forEach((entry) => {
    if (typeof entry.date !== 'string' || !Number.isFinite(Number(entry[field]))) return
    const key = toKey(parseDate(entry.date))
    if (key.includes('NaN')) return
    sums[key] = (sums[key] || 0) + Number(entry[field])
  })
  return sums
}

export function pearson(points, xKey, yKey) {
  if (points.length < 2) return null
  const mx = avg(points.map((p) => p[xKey]))
  const my = avg(points.map((p) => p[yKey]))
  let sxy = 0
  let sxx = 0
  let syy = 0
  points.forEach((p) => {
    sxy += (p[xKey] - mx) * (p[yKey] - my)
    sxx += (p[xKey] - mx) ** 2
    syy += (p[yKey] - my) ** 2
  })
  return sxx === 0 || syy === 0 ? null : sxy / Math.sqrt(sxx * syy)
}

export function computeDrivers({ moodEntries, sleepEntries, waterEntries, waterGoal, exerciseEntries }) {
  const items = []
  const valid = moodEntries.filter((entry) => Number.isFinite(entry.mood))
  const hasTag = (entry, id) => Array.isArray(entry.tags) && entry.tags.includes(id)

  TAGS.forEach((tag) => {
    const withTag = valid.filter((entry) => hasTag(entry, tag.id)).map((entry) => entry.mood)
    const without = valid.filter((entry) => !hasTag(entry, tag.id)).map((entry) => entry.mood)
    if (withTag.length >= MIN_GROUP && without.length >= MIN_GROUP) {
      items.push({
        id: `tag-${tag.id}`,
        emoji: tag.emoji,
        labelKey: `tag.${tag.id}`,
        delta: avg(withTag) - avg(without),
        withN: withTag.length,
        withoutN: without.length,
      })
    }
  })

  const moodByDay = dailyAverages(moodEntries, 'mood')
  const moodDays = Object.keys(moodByDay).filter((key) => !key.includes('NaN'))

  const addHabit = (id, emoji, labelKey, universe, isWith) => {
    const withList = []
    const withoutList = []
    universe.forEach((key) => (isWith(key) ? withList : withoutList).push(moodByDay[key]))
    if (withList.length >= MIN_GROUP && withoutList.length >= MIN_GROUP) {
      items.push({
        id,
        emoji,
        labelKey,
        delta: avg(withList) - avg(withoutList),
        withN: withList.length,
        withoutN: withoutList.length,
      })
    }
  }

  const sleepByDay = dailySums(sleepEntries, 'hours')
  addHabit('habit-sleep', '😴', 'drivers.sleep', moodDays.filter((key) => key in sleepByDay), (key) => sleepByDay[key] >= 7)

  const exerciseDays = new Set(Object.keys(dailySums(exerciseEntries, 'duration')))
  addHabit('habit-exercise', '🏃', 'drivers.exercise', moodDays, (key) => exerciseDays.has(key))

  const waterByDay = dailySums(waterEntries, 'ml')
  addHabit('habit-water', '💧', 'drivers.water', moodDays.filter((key) => key in waterByDay), (key) => waterByDay[key] >= waterGoal)

  return items.sort((a, b) => Math.abs(b.delta) - Math.abs(a.delta))
}

export function useMoodDrivers() {
  const { moodEntries, sleepEntries, waterEntries, waterGoal, exerciseEntries } = useHealthData()
  return useMemo(
    () => computeDrivers({ moodEntries, sleepEntries, waterEntries, waterGoal, exerciseEntries }),
    [moodEntries, sleepEntries, waterEntries, waterGoal, exerciseEntries]
  )
}