import { useMemo } from 'react'
import { useHealthData } from '../context/HealthDataContext'
import { dayNumber, toKey, toKeys } from './analytics'

export function computeStreaks({ moodEntries, sleepEntries, waterEntries, exerciseEntries, mealEntries, doseLogs }) {
  const allKeys = [
    ...toKeys(moodEntries),
    ...toKeys(sleepEntries),
    ...toKeys(waterEntries),
    ...toKeys(exerciseEntries),
    ...toKeys(mealEntries),
    ...toKeys(doseLogs),
  ]
  const nums = [...new Set(allKeys.map(dayNumber))].filter(Number.isFinite).sort((a, b) => a - b)
  const numSet = new Set(nums)

  let longest = 0
  let run = 0
  nums.forEach((n, i) => {
    run = i > 0 && n === nums[i - 1] + 1 ? run + 1 : 1
    longest = Math.max(longest, run)
  })

  const todayNum = dayNumber(toKey(new Date()))
  let cursor = numSet.has(todayNum) ? todayNum : todayNum - 1
  let current = 0
  while (numSet.has(cursor)) {
    current += 1
    cursor -= 1
  }

  return { current, longest }
}

export function useStreak() {
  const health = useHealthData()
  const { moodEntries, sleepEntries, waterEntries, exerciseEntries, mealEntries, doseLogs } = health
  return useMemo(
    () => computeStreaks({ moodEntries, sleepEntries, waterEntries, exerciseEntries, mealEntries, doseLogs }),
    [moodEntries, sleepEntries, waterEntries, exerciseEntries, mealEntries, doseLogs]
  )
}