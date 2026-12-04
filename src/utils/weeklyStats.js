import { computeStreaks } from './streaks'
import { dailyAverages, toKey } from './analytics'
import { dailySums } from './drivers'

export function computeWeeklyStats(health, locale) {
  const { moodEntries, sleepEntries, waterEntries, waterGoal, exerciseEntries, mealEntries, doseLogs } = health

  const moodByDay = dailyAverages(moodEntries, 'mood')
  const sleepByDay = dailySums(sleepEntries, 'hours')
  const waterByDay = dailySums(waterEntries, 'ml')
  const exerciseByDay = dailySums(exerciseEntries, 'duration')

  const today = new Date()
  today.setHours(0, 0, 0, 0)

  const days = []
  for (let i = 6; i >= 0; i -= 1) {
    const date = new Date(today)
    date.setDate(today.getDate() - i)
    const key = toKey(date)
    days.push({
      key,
      date,
      label: date.toLocaleDateString(locale, { weekday: 'short' }),
      mood: key in moodByDay ? Number(moodByDay[key].toFixed(2)) : null,
    })
  }

  const moods = days.filter((day) => day.mood !== null)
  const avgMood = moods.length ? moods.reduce((sum, day) => sum + day.mood, 0) / moods.length : null

  let bestDay = null
  moods.forEach((day) => {
    if (!bestDay || day.mood > bestDay.mood) bestDay = day
  })

  const sleepTotals = days.filter((day) => day.key in sleepByDay).map((day) => sleepByDay[day.key])
  const avgSleep = sleepTotals.length ? sleepTotals.reduce((sum, value) => sum + value, 0) / sleepTotals.length : null

  const waterGoalDays = days.filter((day) => (waterByDay[day.key] || 0) >= waterGoal).length
  const workoutDays = days.filter((day) => day.key in exerciseByDay).length
  const exerciseMinutes = days.reduce((sum, day) => sum + (exerciseByDay[day.key] || 0), 0)

  const { current } = computeStreaks({ moodEntries, sleepEntries, waterEntries, exerciseEntries, mealEntries, doseLogs })

  const short = { month: 'short', day: 'numeric' }
  const range = `${days[0].date.toLocaleDateString(locale, short)} – ${days[6].date.toLocaleDateString(locale, short)}`

  return {
    days,
    range,
    avgMood,
    loggedDays: moods.length,
    bestDay: bestDay
      ? {
          label: bestDay.date.toLocaleDateString(locale, { weekday: 'long', month: 'long', day: 'numeric' }),
          mood: bestDay.mood,
        }
      : null,
    avgSleep,
    waterGoalDays,
    workoutDays,
    exerciseMinutes,
    streak: current,
  }
}