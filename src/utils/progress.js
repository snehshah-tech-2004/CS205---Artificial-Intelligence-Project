import { useMemo } from 'react'
import { useHealthData } from '../context/HealthDataContext'
import { useGoalTargets } from './goals'
import { getDayData } from './dayData'
import { computeStreaks } from './streaks'
import { getTodayFormatted } from './helpers'

export const QUEST_BONUS = 25

const QUESTS = {
  note: {
    emoji: '✍️',
    check: (d) => ({ value: d.moods.some((m) => typeof m.note === 'string' && m.note.trim()) ? 1 : 0, target: 1 }),
  },
  hydrate: {
    emoji: '💧',
    check: (d, ctx) => ({
      value: d.waterMl,
      target: Math.max(250, Math.round((ctx.waterGoal * 0.75) / 50) * 50),
    }),
  },
  move: {
    emoji: '🏃',
    check: (d, ctx) => ({ value: d.exerciseMinutes, target: Math.min(15, ctx.targets.exercise) }),
  },
  sleep: { emoji: '😴', check: (d) => ({ value: d.sleep.length ? 1 : 0, target: 1 }) },
  meal: { emoji: '🍽️', check: (d) => ({ value: d.meals.length ? 1 : 0, target: 1 }) },
  tag: {
    emoji: '🏷️',
    check: (d) => ({ value: d.moods.some((m) => Array.isArray(m.tags) && m.tags.length) ? 1 : 0, target: 1 }),
  },
  twice: { emoji: '🔁', check: (d) => ({ value: Math.min(2, d.moods.length), target: 2 }) },
}

const QUEST_IDS = Object.keys(QUESTS)

// Three quests per date, chosen deterministically from the date string.
export function questIdsFor(date) {
  let seed = 0
  for (const char of date) seed += char.charCodeAt(0)
  const start = seed % QUEST_IDS.length
  return [0, 3, 6].map((step) => QUEST_IDS[(start + step) % QUEST_IDS.length])
}

export function evaluateQuests(data, date, ctx) {
  return questIdsFor(date).map((id) => {
    const { value, target } = QUESTS[id].check(data, ctx)
    return { id, emoji: QUESTS[id].emoji, value, target, done: value >= target }
  })
}

function dayXp(d, ctx) {
  let xp = Math.min(3, d.moods.length) * 10
  if (d.moods.some((m) => typeof m.note === 'string' && m.note.trim())) xp += 5
  if (d.sleep.length) xp += 10
  xp += d.waterMl >= ctx.waterGoal ? 15 : d.waterMl > 0 ? 5 : 0
  if (d.exercise.length) xp += 20
  if (d.meals.length) xp += 10
  if (d.doses.length) xp += 5
  return xp
}

export function computeProgress(health, targets) {
  const ctx = { waterGoal: health.waterGoal, targets }
  const dates = new Set()

  ;[health.moodEntries, health.sleepEntries, health.waterEntries, health.exerciseEntries, health.mealEntries, health.doseLogs].forEach(
    (list) =>
      list.forEach((entry) => {
        if (typeof entry.date === 'string' && entry.date.split('/').length === 3) dates.add(entry.date)
      })
  )

  let xp = 0
  let perfectDays = 0
  dates.forEach((date) => {
    const data = getDayData(health, date)
    xp += dayXp(data, ctx)
    if (evaluateQuests(data, date, ctx).every((quest) => quest.done)) {
      xp += QUEST_BONUS
      perfectDays += 1
    }
  })

  const { longest } = computeStreaks(health)
  xp += longest * 5

  const level = Math.max(1, Math.floor((1 + Math.sqrt(1 + (8 * xp) / 100)) / 2))
  const floor = (100 * level * (level - 1)) / 2
  const next = (100 * level * (level + 1)) / 2

  return {
    xp,
    level,
    perfectDays,
    into: xp - floor,
    needed: next - floor,
    progress: (xp - floor) / (next - floor),
  }
}

export function useProgress() {
  const health = useHealthData()
  const targets = useGoalTargets()
  const { moodEntries, sleepEntries, waterEntries, exerciseEntries, mealEntries, doseLogs, medications, waterGoal } = health

  return useMemo(
    () => computeProgress(health, targets),
    [moodEntries, sleepEntries, waterEntries, exerciseEntries, mealEntries, doseLogs, medications, waterGoal, targets]
  )
}

export function useTodayQuests() {
  const health = useHealthData()
  const targets = useGoalTargets()
  const { moodEntries, sleepEntries, waterEntries, exerciseEntries, mealEntries, doseLogs, medications, waterGoal } = health
  const today = getTodayFormatted()

  return useMemo(
    () => evaluateQuests(getDayData(health, today), today, { waterGoal, targets }),
    [moodEntries, sleepEntries, waterEntries, exerciseEntries, mealEntries, doseLogs, medications, waterGoal, targets, today]
  )
}