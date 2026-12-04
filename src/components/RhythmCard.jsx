import { useMemo, useState } from 'react'
import { useHealthData } from '../context/HealthDataContext'
import { useLanguage } from '../i18n/LanguageContext'
import { dailyAverages } from '../utils/analytics'
import { moodEmoji } from '../utils/moods'
import { CardHeader, EmptyState } from './Ui'

const MIN_SAMPLES = 2
const MIN_DAYS = 7
const WEEK_ORDER = [1, 2, 3, 4, 5, 6, 0]
const TIMES = [
  { id: 'morning', emoji: '🌅' },
  { id: 'afternoon', emoji: '☀️' },
  { id: 'evening', emoji: '🌆' },
  { id: 'night', emoji: '🌙' },
]

function bucketOf(hour) {
  if (hour >= 5 && hour <= 11) return 'morning'
  if (hour >= 12 && hour <= 16) return 'afternoon'
  if (hour >= 17 && hour <= 21) return 'evening'
  return 'night'
}

function RhythmCard() {
  const { t, locale } = useLanguage()
  const { moodEntries } = useHealthData()
  const [selected, setSelected] = useState(null)

  const data = useMemo(() => {
    const byDay = dailyAverages(moodEntries, 'mood')
    const week = Array.from({ length: 7 }, () => ({ total: 0, count: 0 }))
    let days = 0

    Object.entries(byDay).forEach(([key, value]) => {
      const [y, m, d] = key.split('-').map(Number)
      const weekday = new Date(y, m - 1, d).getDay()
      if (Number.isNaN(weekday)) return
      week[weekday].total += value
      week[weekday].count += 1
      days += 1
    })

    const times = { morning: { total: 0, count: 0 }, afternoon: { total: 0, count: 0 }, evening: { total: 0, count: 0 }, night: { total: 0, count: 0 } }
    moodEntries.forEach((entry) => {
      if (!Number.isFinite(entry.mood)) return
      const hour = new Date(entry.timestamp).getHours()
      if (Number.isNaN(hour)) return
      const bucket = times[bucketOf(hour)]
      bucket.total += entry.mood
      bucket.count += 1
    })

    return { week, times, days }
  }, [moodEntries])

  const weekAvg = data.week.map((w) => (w.count >= MIN_SAMPLES ? w.total / w.count : null))
  let bestDay = null
  weekAvg.forEach((avg, index) => {
    if (avg !== null && (bestDay === null || avg > weekAvg[bestDay])) bestDay = index
  })
  let lowDay = null
  weekAvg.forEach((avg, index) => {
    if (avg !== null && index !== bestDay && (lowDay === null || avg < weekAvg[lowDay])) lowDay = index
  })

  const timeAvg = Object.fromEntries(
    TIMES.map((item) => {
      const slot = data.times[item.id]
      return [item.id, slot.count >= MIN_SAMPLES ? slot.total / slot.count : null]
    })
  )
  let bestTime = null
  TIMES.forEach((item) => {
    if (timeAvg[item.id] !== null && (bestTime === null || timeAvg[item.id] > timeAvg[bestTime])) bestTime = item.id
  })

  const dayShort = (i) => new Date(2023, 0, 1 + i).toLocaleDateString(locale, { weekday: 'short' })
  const dayLong = (i) => new Date(2023, 0, 1 + i).toLocaleDateString(locale, { weekday: 'long' })

  if (data.days < MIN_DAYS) {
    return (
      <div className="card">
        <CardHeader emoji="🎢" title={t('rhythm.title')} subtitle={t('rhythm.subtitle')} />
        <EmptyState emoji="🌱" text={t('rhythm.empty')} />
      </div>
    )
  }

  const active = selected ?? bestDay ?? 0
  const activeAvg = weekAvg[active]

  return (
    <div className="card">
      <CardHeader emoji="🎢" title={t('rhythm.title')} subtitle={t('rhythm.subtitle')} />

      <div className="mb-5 space-y-2">
        {bestDay !== null && (
          <p className="rounded-2xl bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-300">
            👑 {t('rhythm.bestDay', { day: dayLong(bestDay), avg: weekAvg[bestDay].toFixed(1) })}
          </p>
        )}
        {bestTime !== null && (
          <p className="rounded-2xl bg-indigo-50 px-4 py-3 text-sm font-medium text-indigo-800 dark:bg-indigo-950/50 dark:text-indigo-200">
            {TIMES.find((item) => item.id === bestTime).emoji}{' '}
            {t('rhythm.bestTime', { time: t(`rhythm.time.${bestTime}`).toLowerCase(), avg: timeAvg[bestTime].toFixed(1) })}
          </p>
        )}
      </div>

      <p className="field-label">{t('rhythm.weekday')}</p>
      <div className="grid grid-cols-7 gap-1.5 sm:gap-2">
        {WEEK_ORDER.map((index) => {
          const avg = weekAvg[index]
          const isActive = active === index
          return (
            <button
              key={index}
              type="button"
              onClick={() => setSelected(index)}
              aria-pressed={isActive}
              aria-label={avg === null ? t('rhythm.dayNone', { day: dayLong(index) }) : t('rhythm.dayInfo', { day: dayLong(index), avg: avg.toFixed(1), n: data.week[index].count })}
              className={`flex min-w-0 flex-col items-center rounded-2xl border-2 px-0.5 pb-2 pt-1.5 transition-all ${
                isActive
                  ? 'border-indigo-500 bg-indigo-50 shadow-md dark:bg-indigo-950/50'
                  : 'border-transparent hover:bg-gray-50 dark:hover:bg-white/5'
              }`}
            >
              <span className="h-6 text-xs">{index === bestDay ? '👑' : index === lowDay ? '☁️' : ''}</span>
              <span className="flex h-24 w-full items-end justify-center">
                <span
                  className={`w-3/5 max-w-[28px] rounded-t-lg transition-all duration-500 ${
                    avg === null ? 'bg-gray-200 dark:bg-white/10' : 'bg-gradient-to-t from-indigo-600 to-indigo-300'
                  }`}
                  style={{ height: avg === null ? '8%' : `${Math.max(14, (avg / 5) * 100)}%` }}
                />
              </span>
              <span className="mt-1 text-base leading-none">{avg === null ? '·' : moodEmoji(avg)}</span>
              <span className="mt-1 truncate text-[11px] font-bold text-gray-600 dark:text-gray-300">{dayShort(index)}</span>
            </button>
          )
        })}
      </div>
      <p aria-live="polite" className="mt-3 text-sm font-medium text-gray-700 dark:text-gray-200">
        {activeAvg === null
          ? t('rhythm.dayNone', { day: dayLong(active) })
          : t('rhythm.dayInfo', { day: dayLong(active), avg: activeAvg.toFixed(1), n: data.week[active].count })}
      </p>

      <p className="field-label mt-6">{t('rhythm.timeOfDay')}</p>
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        {TIMES.map((item) => {
          const avg = timeAvg[item.id]
          const best = item.id === bestTime
          return (
            <div
              key={item.id}
              className={`min-w-0 rounded-2xl p-3 text-center ${
                best ? 'bg-indigo-50 ring-2 ring-indigo-400 dark:bg-indigo-950/50' : 'bg-gray-50 dark:bg-white/5'
              }`}
            >
              <p className="text-2xl">{item.emoji}</p>
              <p className="truncate text-xs font-semibold text-gray-500 dark:text-gray-400">{t(`rhythm.time.${item.id}`)}</p>
              <p className="mt-1 text-lg font-extrabold text-gray-900 dark:text-white">
                {avg === null ? '—' : `${moodEmoji(avg)} ${avg.toFixed(1)}`}
              </p>
              <p className="text-[11px] text-gray-500 dark:text-gray-400">
                {avg === null ? '' : t('rhythm.timeInfo', { avg: avg.toFixed(1), n: data.times[item.id].count }).split(' · ')[1]}
              </p>
            </div>
          )
        })}
      </div>

      <p className="mt-4 text-xs text-gray-500 dark:text-gray-400">{t('rhythm.note')}</p>
    </div>
  )
}

export default RhythmCard