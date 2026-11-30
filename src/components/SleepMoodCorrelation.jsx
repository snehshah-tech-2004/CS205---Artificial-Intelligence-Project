import { useMemo } from 'react'
import { ScatterChart, Scatter, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts'
import { useHealthData } from '../context/HealthDataContext'
import { dailyAverages } from '../utils/analytics'

const MIN_DAYS = 5

function average(list) {
  return list.reduce((sum, value) => sum + value, 0) / list.length
}

function SleepMoodCorrelation() {
  const { moodEntries, sleepEntries } = useHealthData()

  const { points, r } = useMemo(() => {
    const mood = dailyAverages(moodEntries, 'mood')
    const sleep = dailyAverages(sleepEntries, 'hours')
    const points = Object.keys(sleep)
      .filter((key) => key in mood)
      .map((key) => ({ hours: Number(sleep[key].toFixed(1)), mood: Number(mood[key].toFixed(2)) }))

    if (points.length < 2) return { points, r: null }

    const mx = average(points.map((p) => p.hours))
    const my = average(points.map((p) => p.mood))
    let sxy = 0
    let sxx = 0
    let syy = 0
    points.forEach((p) => {
      sxy += (p.hours - mx) * (p.mood - my)
      sxx += (p.hours - mx) ** 2
      syy += (p.mood - my) ** 2
    })
    const r = sxx === 0 || syy === 0 ? null : sxy / Math.sqrt(sxx * syy)
    return { points, r }
  }, [moodEntries, sleepEntries])

  const longSleep = points.filter((p) => p.hours >= 7).map((p) => p.mood)
  const shortSleep = points.filter((p) => p.hours < 7).map((p) => p.mood)

  let insight
  if (points.length < MIN_DAYS) {
    insight = `Log both sleep and mood on at least ${MIN_DAYS} days to see a pattern. You have ${points.length} so far.`
  } else if (r === null) {
    insight = 'Your sleep hours or mood barely change, so no pattern can be measured yet.'
  } else if (Math.abs(r) < 0.2) {
    insight = `No clear link between sleep and mood in your data yet (r = ${r.toFixed(2)}).`
  } else {
    const strength = Math.abs(r) < 0.4 ? 'a weak' : Math.abs(r) < 0.6 ? 'a moderate' : 'a strong'
    const direction = r > 0 ? 'positive' : 'negative'
    const meaning = r > 0 ? 'more sleep tends to go with a better mood' : 'more sleep tends to go with a lower mood'
    insight = `There is ${strength} ${direction} link (r = ${r.toFixed(2)}): ${meaning}.`
  }

  return (
    <div className="bg-white dark:bg-gray-800 rounded-lg shadow-lg p-4 sm:p-6">
      <h2 className="text-2xl font-semibold text-gray-800 dark:text-gray-100 mb-1">Sleep vs mood</h2>
      <p className="text-sm text-gray-600 dark:text-gray-300 mb-4">
        Each dot is one day that has both a sleep and a mood entry.
      </p>

      <p className="mb-2 p-3 rounded-lg bg-indigo-50 text-indigo-800 dark:bg-indigo-950/50 dark:text-indigo-200">
        {insight}
      </p>
      {points.length >= MIN_DAYS && longSleep.length > 0 && shortSleep.length > 0 && (
        <p className="mb-2 text-sm text-gray-700 dark:text-gray-200">
          On days with 7+ hours of sleep your average mood was {average(longSleep).toFixed(1)}, versus{' '}
          {average(shortSleep).toFixed(1)} on shorter nights.
        </p>
      )}
      <p className="mb-4 text-xs text-gray-500 dark:text-gray-400">
        This shows a pattern in your own data, not proof that one causes the other.
      </p>

      {points.length === 0 ? (
        <p className="text-gray-500 dark:text-gray-400 text-center py-8">
          No days with both sleep and mood yet.
        </p>
      ) : (
        <ResponsiveContainer width="100%" height={300}>
          <ScatterChart margin={{ top: 10, right: 16, bottom: 20, left: 0 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="var(--chart-grid)" />
            <XAxis
              type="number"
              dataKey="hours"
              name="Sleep"
              unit=" h"
              domain={[0, 'auto']}
              stroke="var(--chart-axis)"
              tick={{ fill: 'var(--chart-axis)', fontSize: 12 }}
              label={{ value: 'Hours slept', position: 'bottom', fill: 'var(--chart-axis)', fontSize: 12 }}
            />
            <YAxis
              type="number"
              dataKey="mood"
              name="Mood"
              domain={[1, 5]}
              ticks={[1, 2, 3, 4, 5]}
              stroke="var(--chart-axis)"
              tick={{ fill: 'var(--chart-axis)', fontSize: 12 }}
              width={32}
            />
            <Tooltip
              cursor={{ strokeDasharray: '3 3' }}
              contentStyle={{
                backgroundColor: 'var(--chart-tooltip-bg)',
                border: '1px solid var(--chart-tooltip-border)',
                borderRadius: '0.5rem',
                color: 'var(--chart-tooltip-text)',
              }}
              labelStyle={{ color: 'var(--chart-tooltip-text)' }}
              itemStyle={{ color: 'var(--chart-tooltip-text)' }}
            />
            <Scatter data={points} fill="var(--chart-series)" />
          </ScatterChart>
        </ResponsiveContainer>
      )}
    </div>
  )
}

export default SleepMoodCorrelation