import { useMemo } from 'react'
import { useHealthData } from '../context/HealthDataContext'
import { computeStreaks } from './streaks'

export const ACHIEVEMENTS = [
  { id: 'first', emoji: '🌱', stat: 'moods', target: 1 },
  { id: 'mood30', emoji: '📝', stat: 'moods', target: 30 },
  { id: 'mood100', emoji: '💯', stat: 'moods', target: 100 },
  { id: 'streak3', emoji: '🔥', stat: 'streak', target: 3 },
  { id: 'streak7', emoji: '⚡', stat: 'streak', target: 7 },
  { id: 'streak30', emoji: '👑', stat: 'streak', target: 30 },
  { id: 'hydro7', emoji: '💧', stat: 'hydrationDays', target: 7 },
  { id: 'sleep7', emoji: '😴', stat: 'sleepDays', target: 7 },
  { id: 'workout10', emoji: '🏃', stat: 'workoutDays', target: 10 },
]

function sumByDate(entries, field) {
  const totals = {}
  entries.forEach((entry) => {
    if (typeof entry.date !== 'string') return
    totals[entry.date] = (totals[entry.date] || 0) + (Number(entry[field]) || 0)
  })
  return totals
}

export function useAchievements() {
  const { moodEntries, sleepEntries, waterEntries, waterGoal, exerciseEntries, mealEntries, doseLogs } =
    useHealthData()

  return useMemo(() => {
    const streaks = computeStreaks({ moodEntries, sleepEntries, waterEntries, exerciseEntries, mealEntries, doseLogs })

    const stats = {
      moods: moodEntries.filter((entry) => Number.isFinite(entry.mood)).length,
      streak: streaks.longest,
      hydrationDays: Object.values(sumByDate(waterEntries, 'ml')).filter((total) => total >= waterGoal).length,
      sleepDays: Object.values(sumByDate(sleepEntries, 'hours')).filter((total) => total >= 7).length,
      workoutDays: new Set(exerciseEntries.map((entry) => entry.date)).size,
    }

    const items = ACHIEVEMENTS.map((item) => {
      const value = stats[item.stat]
      return { ...item, value, unlocked: value >= item.target }
    })

    return { items, stats }
  }, [moodEntries, sleepEntries, waterEntries, waterGoal, exerciseEntries, mealEntries, doseLogs])
}