import { useMemo, useState } from 'react'
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { useHealthData } from '../context/HealthDataContext'
import { useLanguage } from '../i18n/LanguageContext'
import { getTodayFormatted } from '../utils/helpers'
import { dailyAverages, dayNumber, formatKey, toKey, toKeys } from '../utils/analytics'
import { MOOD_EMOJI } from '../utils/moods'
import { axisProps, gridProps, tooltipProps } from '../utils/chartTheme'
import ProgressRing from './ProgressRing'
import { CardHeader } from './Ui'
import { gradientDefs } from './ChartCard'
import MoodDrivers from './MoodDrivers'
import Achievements from './Achievements'
import AiInsights from './AiInsights'
import AskYourData from './AskYourData'
import AiExtras from './AiExtras'
import MoodHeatmap from './MoodHeatmap'
import SleepMoodCorrelation from './SleepMoodCorrelation'
import HabitCorrelations from './HabitCorrelations'
import ShareProgress from './ShareProgress'

const RANGES = [
  { id: '7' },
  { id: '30' },
  { id: '90' },
  { id: '365' },
  { id: 'all' },
  { id: 'custom' },
]

function StatCard({ emoji, label, value, sub }) {
  return (
    <div className="rounded-2xl border border-black/5 bg-gray-50/70 p-4 dark:border-white/10 dark:bg-white/5">
      <div
        aria-hidden="true"
        className="mb-3 flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-100 text-xl dark:bg-indigo-950/60"
      >
        {emoji}
      </div>
      <p className="text-xs font-semibold text-gray-500 dark:text-gray-400">{label}</p>
      <p className="mt-0.5 text-xl font-extrabold text-gray-900 dark:text-white">{value}</p>
      {sub && <p className="mt-0.5 text-xs text-gray-500 dark:text-gray-400">{sub}</p>}
    </div>
  )
}

function AnalyticsView() {
  const { t, locale } = useLanguage()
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
    { id: 'mood', label: t('analytics.goals.mood'), done: moodEntries.some((e) => e.date === today) },
    { id: 'sleep', label: t('analytics.goals.sleep'), done: sleepEntries.some((e) => e.date === today) },
    { id: 'water', label: t('analytics.goals.water', { goal: waterGoal }), done: waterToday >= waterGoal },
    { id: 'workout', label: t('analytics.goals.workout'), done: exerciseEntries.some((e) => e.date === today) },
    { id: 'meal', label: t('analytics.goals.meal'), done: mealEntries.some((e) => e.date === today) },
  ]
  const goalsDone = goals.filter((goal) => goal.done).length

  const chart = useMemo(() => {
    const averages = dailyAverages(moodEntries, 'mood')
    const keys = Object.keys(averages).sort()
    const end = new Date()
    end.setHours(0, 0, 0, 0)

    let start
    if (range === 'custom') {
      if (!from) return { error: 'analytics.trend.errStart' }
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
    if (span < 1) return { error: 'analytics.trend.errOrder' }
    if (span > 1000) return { error: 'analytics.trend.errLong' }

    const byMonth = span > 120
    const buckets = new Map()
    for (let i = 0; i < span; i++) {
      const date = new Date(start)
      date.setDate(start.getDate() + i)
      const key = toKey(date)
      const bucketKey = byMonth ? key.slice(0, 7) : key
      if (!buckets.has(bucketKey)) {
        const label = byMonth
          ? date.toLocaleDateString(locale, { month: 'short', year: '2-digit' })
          : date.toLocaleDateString(locale, { month: 'numeric', day: 'numeric' })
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
  }, [moodEntries, range, from, to, locale])

  const hasPoints = chart.data?.some((point) => point.mood !== null)

  return (
    <div className="space-y-6">
      <div className="card">
        <CardHeader emoji="📊" title={t('analytics.stats.title')} />
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-3">
          <StatCard emoji="📝" label={t('analytics.stats.entries')} value={stats.total} />
          <StatCard
            emoji="⭐"
            label={t('analytics.stats.average')}
            value={stats.average === null ? '—' : stats.average.toFixed(2)}
            sub={t('analytics.stats.outOf5')}
          />
          <StatCard
            emoji={stats.common ? MOOD_EMOJI[stats.common[0]] : '🙂'}
            label={t('analytics.stats.common')}
            value={stats.common ? `${stats.common[0]} – ${t(`mood.label.${stats.common[0]}`)}` : '—'}
            sub={stats.common ? t('analytics.stats.times', { count: stats.common[1] }) : undefined}
          />
          <StatCard
            emoji="🌞"
            label={t('analytics.stats.best')}
            value={stats.best ? formatKey(stats.best[0], locale) : '—'}
            sub={stats.best ? t('analytics.stats.dayAvg', { value: stats.best[1].toFixed(1) }) : undefined}
          />
          <StatCard
            emoji="🌧️"
            label={t('analytics.stats.worst')}
            value={stats.worst ? formatKey(stats.worst[0], locale) : '—'}
            sub={stats.worst ? t('analytics.stats.dayAvg', { value: stats.worst[1].toFixed(1) }) : undefined}
          />
          <StatCard
            emoji="🔥"
            label={t('analytics.stats.streak')}
            value={t(stats.current === 1 ? 'analytics.stats.day' : 'analytics.stats.days', { n: stats.current })}
            sub={t('analytics.stats.longest', { n: stats.longest })}
          />
        </div>
      </div>

      <div className="card">
        <div className="mb-5 flex items-center gap-4">
          <ProgressRing value={goalsDone / goals.length} size={64} stroke={7}>
            <span className="text-sm font-extrabold text-gray-900 dark:text-white">
              {goalsDone}/{goals.length}
            </span>
          </ProgressRing>
          <div>
            <h2 className="text-lg font-bold text-gray-900 dark:text-white">{t('analytics.goals.title')}</h2>
            <p className="text-sm text-gray-500 dark:text-gray-400">
              {t('analytics.goals.progress', { done: goalsDone, total: goals.length })}
            </p>
          </div>
        </div>
        <ul className="grid grid-cols-1 gap-2 sm:grid-cols-2">
          {goals.map((goal) => (
            <li
              key={goal.id}
              className={`flex items-center gap-3 rounded-2xl p-3 text-sm font-medium ${
                goal.done
                  ? 'bg-emerald-50 text-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-300'
                  : 'bg-gray-50 text-gray-700 dark:bg-white/5 dark:text-gray-200'
              }`}
            >
              <span
                aria-hidden="true"
                className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-xs font-bold ${
                  goal.done ? 'bg-emerald-600 text-white' : 'border-2 border-gray-300 dark:border-gray-600'
                }`}
              >
                {goal.done ? '✓' : ''}
              </span>
              <span>{goal.label}</span>
              <span className="sr-only">{goal.done ? t('analytics.goals.done') : t('analytics.goals.notDone')}</span>
            </li>
          ))}
        </ul>
      </div>

      <div className="card">
        <CardHeader emoji="📈" title={t('analytics.trend.title')} />

        <div className="mb-5 inline-flex max-w-full flex-wrap gap-1 rounded-2xl bg-gray-100 p-1 dark:bg-white/5">
          {RANGES.map((option) => (
            <button
              key={option.id}
              type="button"
              onClick={() => setRange(option.id)}
              aria-pressed={range === option.id}
              className={`min-h-[40px] rounded-xl px-3.5 text-sm font-semibold transition-colors ${
                range === option.id
                  ? 'bg-white text-indigo-700 shadow-sm dark:bg-gray-700 dark:text-indigo-200'
                  : 'text-gray-600 hover:text-gray-900 dark:text-gray-300 dark:hover:text-white'
              }`}
            >
              {t(`analytics.range.${option.id}`)}
            </button>
          ))}
        </div>

        {range === 'custom' && (
          <div className="mb-5 flex flex-wrap gap-3">
            <label className="block">
              <span className="field-label">{t('analytics.trend.from')}</span>
              <input type="date" value={from} onChange={(e) => setFrom(e.target.value)} className="field" />
            </label>
            <label className="block">
              <span className="field-label">{t('analytics.trend.to')}</span>
              <input type="date" value={to} onChange={(e) => setTo(e.target.value)} className="field" />
            </label>
          </div>
        )}

        {chart.error ? (
          <p role="alert" className="rounded-xl bg-amber-50 px-3 py-2 text-sm text-amber-800 dark:bg-amber-950/30 dark:text-amber-200">
            {t(chart.error)}
          </p>
        ) : !hasPoints ? (
          <div className="py-10 text-center">
            <span aria-hidden="true" className="text-3xl">🫥</span>
            <p className="mt-2 text-sm text-gray-500 dark:text-gray-400">{t('analytics.trend.empty')}</p>
          </div>
        ) : (
          <>
            <p className="mb-2 text-xs font-semibold text-gray-500 dark:text-gray-400">
              {chart.byMonth ? t('analytics.trend.monthly') : t('analytics.trend.daily')}
            </p>
            <ResponsiveContainer width="100%" height={300}>
              <AreaChart data={chart.data} margin={{ top: 8, right: 12, left: 0, bottom: 0 }}>
                {gradientDefs('trendFill', 0.35, 0.02)}
                <CartesianGrid {...gridProps} />
                <XAxis dataKey="label" {...axisProps} />
                <YAxis
                  domain={[1, 5]}
                  ticks={[1, 2, 3, 4, 5]}
                  width={36}
                  {...axisProps}
                  tick={{ ...axisProps.tick, fontSize: 16 }}
                  tickFormatter={(value) => MOOD_EMOJI[value] || ''}
                />
                <Tooltip {...tooltipProps} />
                <Area
                  type="monotone"
                  dataKey="mood"
                  name={t('analytics.trend.series')}
                  stroke="var(--chart-series)"
                  strokeWidth={3}
                  fill="url(#trendFill)"
                  connectNulls
                  dot={{ r: 3 }}
                  activeDot={{ r: 6 }}
                />
              </AreaChart>
            </ResponsiveContainer>
          </>
        )}
      </div>

      <MoodDrivers />

      <Achievements />

      <AiInsights />

      <AskYourData />

      <AiExtras />

      <MoodHeatmap />

      <SleepMoodCorrelation />

      <HabitCorrelations />

      <ShareProgress />
    </div>
  )
}

export default AnalyticsView