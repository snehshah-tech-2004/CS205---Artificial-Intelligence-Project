import { Fragment, useMemo, useState } from 'react'
import { useHealthData } from '../context/HealthDataContext'
import { useLanguage } from '../i18n/LanguageContext'
import { dailyAverages, toKey } from '../utils/analytics'
import { keyToDate } from '../utils/dayData'
import { MOOD_EMOJI, moodEmoji } from '../utils/moods'
import { MOOD_COLORS, moodColor } from '../utils/moodColors'
import { Icon } from './Icons'
import { CardHeader } from './Ui'
import DayDetail from './DayDetail'

const pad = (n) => String(n).padStart(2, '0')
const MONTHS = Array.from({ length: 12 }, (_, i) => i)
const DAYS = Array.from({ length: 31 }, (_, i) => i + 1)

function MoodHeatmap() {
  const { t, locale } = useLanguage()
  const { moodEntries } = useHealthData()
  const now = new Date()
  const todayMidnight = new Date(now.getFullYear(), now.getMonth(), now.getDate())
  const todayKey = toKey(todayMidnight)

  const [year, setYear] = useState(now.getFullYear())
  const [highlight, setHighlight] = useState(null)
  const [selectedKey, setSelectedKey] = useState(null)

  const averages = useMemo(() => dailyAverages(moodEntries, 'mood'), [moodEntries])

  const summary = useMemo(() => {
    const counts = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 }
    let logged = 0
    let total = 0
    Object.entries(averages).forEach(([key, value]) => {
      if (!key.startsWith(`${year}-`)) return
      counts[Math.min(5, Math.max(1, Math.round(value)))] += 1
      logged += 1
      total += value
    })
    const common = Object.entries(counts).sort((a, b) => b[1] - a[1])[0]
    return {
      counts,
      logged,
      avg: logged ? total / logged : null,
      common: logged ? Number(common[0]) : null,
    }
  }, [averages, year])

  const monthShort = MONTHS.map((m) => new Date(2000, m, 1).toLocaleDateString(locale, { month: 'short' }))
  const monthNarrow = MONTHS.map((m) => new Date(2000, m, 1).toLocaleDateString(locale, { month: 'narrow' }))

  const changeYear = (delta) => {
    setYear((current) => current + delta)
    setSelectedKey(null)
  }

  return (
    <div className="card">
      <CardHeader
        emoji="🗓️"
        title={t('pixels.title')}
        subtitle={t('pixels.subtitle', { n: summary.logged, year })}
      />

      <div className="mb-4 flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={() => changeYear(-1)}
          aria-label={t('pixels.prev')}
          className="flex h-11 w-11 items-center justify-center rounded-xl text-gray-600 hover:bg-gray-100 dark:text-gray-300 dark:hover:bg-white/10"
        >
          <Icon name="chevronLeft" />
        </button>
        <span className="text-xl font-extrabold tabular-nums text-gray-900 dark:text-white">{year}</span>
        <button
          type="button"
          onClick={() => changeYear(1)}
          disabled={year >= now.getFullYear()}
          aria-label={t('pixels.next')}
          className="flex h-11 w-11 items-center justify-center rounded-xl text-gray-600 hover:bg-gray-100 disabled:opacity-30 dark:text-gray-300 dark:hover:bg-white/10"
        >
          <Icon name="chevronRight" />
        </button>
      </div>

      <div className="mb-5 grid grid-cols-3 gap-2">
        {[
          [t('pixels.statDays'), summary.logged],
          [t('pixels.statAvg'), summary.avg === null ? '—' : summary.avg.toFixed(1)],
          [t('pixels.statCommon'), summary.common ? MOOD_EMOJI[summary.common] : '—'],
        ].map(([label, value]) => (
          <div key={label} className="min-w-0 rounded-2xl bg-gray-50 p-3 text-center dark:bg-white/5">
            <p className="truncate text-[11px] font-semibold text-gray-500 dark:text-gray-400">{label}</p>
            <p className="text-xl font-extrabold text-gray-900 dark:text-white">{value}</p>
          </div>
        ))}
      </div>

      <div className="mx-auto max-w-3xl">
        <div className="grid gap-[3px]" style={{ gridTemplateColumns: '1.5rem repeat(12, minmax(0, 1fr))' }}>
          <div />
          {MONTHS.map((m) => (
            <div key={m} className="pb-1 text-center text-[10px] font-bold uppercase text-gray-400">
              <span className="sm:hidden">{monthNarrow[m]}</span>
              <span className="hidden sm:inline">{monthShort[m]}</span>
            </div>
          ))}

          {DAYS.map((d) => (
            <Fragment key={d}>
              <div className="flex items-center justify-end pr-1 text-[10px] font-semibold text-gray-400">{d}</div>
              {MONTHS.map((m) => {
                const date = new Date(year, m, d)
                if (date.getMonth() !== m) return <div key={`${m}-${d}`} />

                const key = `${year}-${pad(m + 1)}-${pad(d)}`
                const avg = key in averages ? averages[key] : null
                const future = date > todayMidnight
                const dimmed = highlight !== null && (avg === null || Math.round(avg) !== highlight)
                const isSelected = selectedKey === key
                const label =
                  avg === null
                    ? t('pixels.dayNone', { date: date.toLocaleDateString(locale, { weekday: 'short', month: 'short', day: 'numeric' }) })
                    : t('pixels.dayAvg', {
                        date: date.toLocaleDateString(locale, { weekday: 'short', month: 'short', day: 'numeric' }),
                        value: avg.toFixed(1),
                      })

                return (
                  <button
                    key={key}
                    type="button"
                    disabled={future}
                    onClick={() => setSelectedKey(isSelected ? null : key)}
                    aria-pressed={isSelected}
                    aria-label={label}
                    title={label}
                    className={`aspect-square w-full rounded-[4px] transition-all ${
                      avg === null ? 'bg-gray-100 dark:bg-white/10' : ''
                    } ${future ? 'cursor-default opacity-30' : 'hover:scale-125'} ${dimmed ? 'opacity-20' : ''} ${
                      isSelected ? 'z-10 scale-125 ring-2 ring-indigo-500 ring-offset-1 ring-offset-white dark:ring-offset-gray-800' : ''
                    } ${key === todayKey && !isSelected ? 'ring-2 ring-gray-900 dark:ring-white' : ''}`}
                    style={avg === null ? undefined : { backgroundColor: moodColor(avg) }}
                  />
                )
              })}
            </Fragment>
          ))}
        </div>
      </div>

      <div className="mt-6">
        <p className="field-label">{t('pixels.distribution')}</p>
        {summary.logged > 0 && (
          <div className="mb-3 flex h-3 w-full overflow-hidden rounded-full bg-gray-100 dark:bg-white/10">
            {[1, 2, 3, 4, 5].map((mood) => (
              <span
                key={mood}
                style={{ width: `${(summary.counts[mood] / summary.logged) * 100}%`, backgroundColor: MOOD_COLORS[mood] }}
              />
            ))}
          </div>
        )}
        <div className="flex flex-wrap gap-2">
          {[5, 4, 3, 2, 1].map((mood) => (
            <button
              key={mood}
              type="button"
              onClick={() => setHighlight(highlight === mood ? null : mood)}
              aria-pressed={highlight === mood}
              aria-label={t(`mood.label.${mood}`)}
              className={`inline-flex min-h-[44px] items-center gap-2 rounded-xl border px-3 text-sm font-semibold transition-colors ${
                highlight === mood
                  ? 'border-indigo-600 bg-indigo-600 text-white'
                  : 'border-gray-200 bg-white text-gray-700 hover:bg-gray-50 dark:border-white/10 dark:bg-gray-800 dark:text-gray-200'
              }`}
            >
              <span aria-hidden="true" className="h-3 w-3 rounded-full" style={{ backgroundColor: MOOD_COLORS[mood] }} />
              <span aria-hidden="true">{MOOD_EMOJI[mood]}</span>
              {summary.counts[mood]}
            </button>
          ))}
        </div>
        <p className="mt-2 text-xs text-gray-500 dark:text-gray-400">{t('pixels.hint')}</p>
      </div>

      {selectedKey && (
        <div className="mt-6 animate-fade-up">
          <DayDetail date={keyToDate(selectedKey)} />
        </div>
      )}
    </div>
  )
}

export default MoodHeatmap