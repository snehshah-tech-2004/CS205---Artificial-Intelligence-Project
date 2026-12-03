import { useHealthData } from '../context/HealthDataContext'
import { getTodayFormatted } from './helpers'

export function useDailyGoals() {
  const { moodEntries, sleepEntries, waterEntries, waterGoal, exerciseEntries, mealEntries } = useHealthData()
  const today = getTodayFormatted()

  const waterToday = waterEntries
    .filter((entry) => entry.date === today)
    .reduce((sum, entry) => sum + (Number(entry.ml) || 0), 0)

  const goals = [
    { id: 'mood', done: moodEntries.some((entry) => entry.date === today) },
    { id: 'sleep', done: sleepEntries.some((entry) => entry.date === today) },
    { id: 'water', done: waterToday >= waterGoal },
    { id: 'workout', done: exerciseEntries.some((entry) => entry.date === today) },
    { id: 'meal', done: mealEntries.some((entry) => entry.date === today) },
  ]

  const done = goals.filter((goal) => goal.done).length
  return { goals, done, total: goals.length, allDone: done === goals.length }
}