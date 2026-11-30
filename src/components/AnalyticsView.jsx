import { useMemo, useState } from 'react'
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts'
import { useHealthData } from '../context/HealthDataContext'
import { getTodayFormatted } from '../utils/helpers'
import { dailyAverages, dayNumber, formatKey, toKey, toKeys } from '../utils/analytics'
import MoodHeatmap from './MoodHeatmap'
import SleepMoodCorrelation from './SleepMoodCorrelation'

const MOOD_LABELS = {
  1: 'Very Low',
  2: 'Low',
  3: 'Neutral',
  4: 'Good',
  5: 'Excellent',
}

const RANGES = [
  { id: '7', label: '7 days' },
  { id: '30', label: '30 days' },
  { id: '90', label: '90 days' },
  { id: '365', label: '1 year' },
  { id: 'all', label: 'All time' },
  { id: 'custom', label: 'Custom' },
]

const cardClass = 'bg-white dark:bg-gray-800 rounded-lg shadow-lg p-4 sm:p-6'

const dateInputClass =
  'min-h-[44px] px-3 py-2 rounded-lg border border-gray-300 bg-white text-gray-800 dark:border-gray-600 dark:bg-gray-700 dark:text-gray-100 dark:[color-scheme:dark]'

function StatCard({ label, value, sub }) {
  return (
    <div className="p-4 bg-gray-50 dark:bg-gray-700 rounded-lg">
      <p className="text-sm text-gray-600 dark:text-gray-300">{label}</p>
      <p className="text-xl font-semibold text-indigo-700 dark:text-indigo-300">{value}</p>
      {sub && <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">{sub}</p>}
    </div>
  )
}

function AnalyticsView() {
  const {
    moodEntries,
    sleepEntries,
    waterEntries,
    waterGoal,
    exerciseEntries,
    mealEntries,
    doseLogs,
  } = useHealthData()
  const [range, setRange] = useState('30')
  const [from, setFrom] = useState('')
  const [to, setTo] = useState('')

  const stats = useMemo(() => {
    const averages = dailyAverages(moodEntries, 'mood')
    const days = Object.entries(averages)
    const valid = moodEntries.filter((entry) => Number.isFinite(entry.mood))

    const average = valid.length ? valid.reduce((sum, entry) => sum + entry.mood, 0) / valid.length : null
    const best = days.length ? days.reduce((a, b) => (b[1] > a[1] ? b : a)) : null
    const worst = days.length ? days.reduce((a, b) => (b[1] < a[1] ? b : a)) : null

    const counts = {}
    valid.forEach((entry) => {
      counts[entry.mood] = (counts[entry.mood] || 0) + 1
    })
    const common = Object.entries(counts).sort((a, b) => b[1] - a[1])[0]

    const allKeys = [
      ...toKeys(moodEntries),
      ...toKeys(sleepEntries),
      ...toKeys(waterEntries),
      ...toKeys(exerciseEntries),
      ...toKeys(mealEntries),
      ...toKeys(doseLogs),
    ]
    const nums = [...new Set(allKeys.map(dayNumber))].sort((a, b) => a - b)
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

    return { total: valid.length, average, best, worst, common, current, longest }
  }, [moodEntries, sleepEntries, waterEntries, exerciseEntries, mealEntries, doseLogs])

  const today = getTodayFormatted()
  const waterToday = waterEntries
    .filter((entry) => entry.date === today)
    .reduce((sum, entry) => sum + entry.ml, 0)
  const goals = [
    { label: 'Log your mood', done: moodEntries.some((e) => e.date === today) },
    { label: 'Log your sleep', done: sleepEntries.some((e) => e.date === today) },
    { label: `Drink ${waterGoal} ml of water`, done: waterToday >= waterGoal },
    { label: 'Log a workout', done: exerciseEntries.some((e) => e.date === today) },
    { label: 'Log a meal', done: mealEntries.some((e) => e.date === today) },
  ]
  const goalsDone = goals.filter((goal) => goal.done).length

  const chart = useMemo(() => {
    const averages = dailyAverages(moodEntries, 'mood')
    const keys = Object.keys(averages).sort()
    const end = new Date()
    end.setHours(0, 0, 0, 0)

    let start
    if (range === 'custom') {
      if (!from) return { error: 'Pick a start date.' }
      start = new Date(`${from}T00:00:00`)
      if (to) end.setTime(new Date(`${to}T00:00:00`).getTime())
    } else if (range === 'all') {
      if (keys.length === 0) return { data: [] }
      const [year, month, day] = keys[0].split('-').map(Number)
      start = new Date(year, month - 1, day)
    } else {
      start = new Date(end)
      start.setDate(start.getDate() - (Number(range) - 1))
    }

    const span = Math.round((end - start) / 86400000) + 1
    if (span < 1) return { error: 'Start date must be before the end date.' }
    if (span > 1000) return { error: 'Range is too long (max 1000 days).' }

    const byMonth = span > 120
    const buckets = new Map()
    for (let i = 0; i < span; i++) {
      const date = new Date(start)
      date.setDate(start.getDate() + i)
      const key = toKey(date)
      const bucketKey = byMonth ? key.slice(0, 7) : key
      if (!buckets.has(bucketKey)) {
        const label = byMonth
          ? date.toLocaleDateString([], { month: 'short', year: '2-digit' })
          : date.toLocaleDateString([], { month: 'numeric', day: 'numeric' })
        buckets.set(bucketKey, { label, total: 0, count: 0 })
      }
      if (key in averages) {
        const bucket = buckets.get(bucketKey)
        bucket.total += averages[key]
        bucket.count += 1
      }
    }

    const data = [...buckets.values()].map((bucket) => ({
      label: bucket.label,
      mood: bucket.count ? Number((bucket.total / bucket.count).toFixed(2)) : null,
    }))
    return { data, byMonth }
  }, [moodEntries, range, from, to])

  const hasPoints = chart.data?.some((point) => point.mood !== null)

  return (
    <div className="space-y-6">
      <div className={cardClass}>
        <h2 className="text-2xl font-semibold text-gray-800 dark:text-gray-100 mb-4">Statistics</h2>
        <div className="grid grid-cols-2 lg:grid-cols-3 gap-3">
          <StatCard label="Mood entries" value={stats.total} />
          <StatCard
            label="Average mood"
            value={stats.average === null ? '—' : stats.average.toFixed(2)}
            sub="out of 5"
          />
          <StatCard
            label="Most common mood"
            value={stats.common ? `${stats.common[0]} – ${MOOD_LABELS[stats.common[0]]}` : '—'}
            sub={stats.common ? `${stats.common[1]} times` : undefined}
          />
          <StatCard
            label="Best day"
            value={stats.best ? formatKey(stats.best[0]) : '—'}
            sub={stats.best ? `average ${stats.best[1].toFixed(1)}` : undefined}
          />
          <StatCard
            label="Worst day"
            value={stats.worst ? formatKey(stats.worst[0]) : '—'}
            sub={stats.worst ? `average ${stats.worst[1].toFixed(1)}` : undefined}
          />
          <StatCard
            label="Logging streak"
            value={`${stats.current} ${stats.current === 1 ? 'day' : 'days'}`}
            sub={`longest ${stats.longest} (any tracker)`}
          />
        </div>
      </div>

      <div className={cardClass}>
        <h2 className="text-2xl font-semibold text-gray-800 dark:text-gray-100 mb-1">Today&apos;s goals</h2>
        <p className="text-sm text-gray-600 dark:text-gray-300 mb-4">
          {goalsDone} of {goals.length} done
        </p>
        <ul className="space-y-2">
          {goals.map((goal) => (
            <li
              key={goal.label}
              className={`flex items-center gap-3 p-3 rounded-lg ${
                goal.done
                  ? 'bg-green-50 text-green-800 dark:bg-green-950/40 dark:text-green-300'
                  : 'bg-gray-50 text-gray-700 dark:bg-gray-700 dark:text-gray-200'
              }`}
            >
              <span aria-hidden="true">{goal.done ? '✓' : '○'}</span>
              <span>{goal.label}</span>
              <span className="sr-only">{goal.done ? 'done' : 'not done'}</span>
            </li>
          ))}
        </ul>
      </div>

      <div className={cardClass}>
        <h2 className="text-2xl font-semibold text-gray-800 dark:text-gray-100 mb-4">Mood trend</h2>

        <div className="flex flex-wrap gap-2 mb-4">
          {RANGES.map((option) => (
            <button
              key={option.id}
              onClick={() => setRange(option.id)}
              aria-pressed={range === option.id}
              className={`min-h-[44px] px-4 rounded-lg text-sm font-medium border transition-colors ${
                range === option.id
                  ? 'bg-indigo-600 text-white border-indigo-600'
                  : 'bg-gray-50 text-gray-800 border-gray-300 hover:bg-gray-100 dark:bg-gray-700 dark:text-gray-100 dark:border-gray-600 dark:hover:bg-gray-600'
              }`}
            >
              {option.label}
            </button>
          ))}
        </div>

        {range === 'custom' && (
          <div className="flex flex-wrap gap-3 mb-4">
            <label className="text-sm text-gray-700 dark:text-gray-300">
              From
              <input
                type="date"
                value={from}
                onChange={(e) => setFrom(e.target.value)}
                className={`${dateInputClass} block mt-1`}
              />
            </label>
            <label className="text-sm text-gray-700 dark:text-gray-300">
              To (optional)
              <input
                type="date"
                value={to}
                onChange={(e) => setTo(e.target.value)}
                className={`${dateInputClass} block mt-1`}
              />
            </label>
          </div>
        )}

        {chart.error ? (
          <p className="text-amber-700 dark:text-amber-300">{chart.error}</p>
        ) : !hasPoints ? (
          <p className="text-gray-500 dark:text-gray-400 text-center py-8">
            No mood entries in this range.
          </p>
        ) : (
          <>
            <p className="text-xs text-gray-500 dark:text-gray-400 mb-2">
              {chart.byMonth ? 'Monthly averages' : 'Daily averages'}
            </p>
            <ResponsiveContainer width="100%" height={300}>
              <LineChart data={chart.data}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--chart-grid)" />
                <XAxis dataKey="label" stroke="var(--chart-axis)" tick={{ fill: 'var(--chart-axis)', fontSize: 12 }} />
                <YAxis domain={[1, 5]} ticks={[1, 2, 3, 4, 5]} stroke="var(--chart-axis)" tick={{ fill: 'var(--chart-axis)', fontSize: 12 }} width={32} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: 'var(--chart-tooltip-bg)',
                    border: '1px solid var(--chart-tooltip-border)',
                    borderRadius: '0.5rem',
                    color: 'var(--chart-tooltip-text)',
                  }}
                  labelStyle={{ color: 'var(--chart-tooltip-text)' }}
                  itemStyle={{ color: 'var(--chart-tooltip-text)' }}
                />
                <Line
                  type="monotone"
                  dataKey="mood"
                  name="Average mood"
                  stroke="var(--chart-series)"
                  strokeWidth={2}
                  connectNulls
                  dot={{ r: 3 }}
                />
              </LineChart>
            </ResponsiveContainer>
          </>
        )}
      </div>

      <MoodHeatmap />

      <SleepMoodCorrelation />
    </div>
  )
}

export default AnalyticsView