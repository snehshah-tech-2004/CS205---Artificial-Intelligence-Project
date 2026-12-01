import { useEffect, useMemo, useRef } from 'react'
import { useHealthData } from '../context/HealthDataContext'
import { useLanguage } from '../i18n/LanguageContext'
import { dailyAverages, formatKey, toKey } from '../utils/analytics'

const MOOD_COLORS = { 1: '#ef4444', 2: '#f97316', 3: '#eab308', 4: '#84cc16', 5: '#22c55e' }
const CELL = 14
const GAP = 3

function colorFor(avg) {
  return MOOD_COLORS[Math.min(5, Math.max(1, Math.round(avg)))]
}

function MoodHeatmap() {
  const { t, locale } = useLanguage()
  const { moodEntries } = useHealthData()
  const scrollRef = useRef(null)

  const { weeks, labels, logged } = useMemo(() => {
    const averages = dailyAverages(moodEntries, 'mood')
    const today = new Date()
    today.setHours(0, 0, 0, 0)

    const start = new Date(today)
    start.setDate(start.getDate() - 364)
    start.setDate(start.getDate() - start.getDay())

    const weeks = []
    const cursor = new Date(start)
    while (cursor <= today) {
      const week = []
      for (let d = 0; d < 7; d++) {
        if (cursor > today) {
          week.push(null)
        } else {
          const key = toKey(cursor)
          week.push({ key, avg: key in averages ? averages[key] : null })
        }
        cursor.setDate(cursor.getDate() + 1)
      }
      weeks.push(week)
    }

    const months = weeks.map((week) => Number(week[0].key.split('-')[1]))
    const labels = weeks.map((week, i) => {
      const show = i === 0 ? months[1] === months[0] : months[i] !== months[i - 1]
      if (!show) return ''
      const [year, month] = week[0].key.split('-').map(Number)
      return new Date(year, month - 1, 1).toLocaleDateString(locale, { month: 'short' })
    })

    const logged = weeks.flat().filter((day) => day && day.avg !== null).length
    return { weeks, labels, logged }
  }, [moodEntries, locale])

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollLeft = scrollRef.current.scrollWidth
    }
  }, [weeks])

  return (
    <div className="bg-white dark:bg-gray-800 rounded-lg shadow-lg p-4 sm:p-6">
      <h2 className="text-2xl font-semibold text-gray-800 dark:text-gray-100 mb-1">{t('heatmap.title')}</h2>
      <p className="text-sm text-gray-600 dark:text-gray-300 mb-4">
        {t(logged === 1 ? 'heatmap.summary1' : 'heatmap.summaryN', { n: logged })}
      </p>

      <div ref={scrollRef} className="overflow-x-auto pb-2">
        <div style={{ width: 'max-content' }}>
          <div className="flex mb-1" style={{ gap: GAP }}>
            {labels.map((label, i) => (
              <div
                key={i}
                className="text-xs text-gray-500 dark:text-gray-400 whitespace-nowrap"
                style={{ width: CELL }}
              >
                {label}
              </div>
            ))}
          </div>

          <div className="flex" style={{ gap: GAP }}>
            {weeks.map((week, i) => (
              <div key={i} className="flex flex-col" style={{ gap: GAP }}>
                {week.map((day, j) => {
                  if (!day) {
                    return <div key={`empty-${j}`} style={{ width: CELL, height: CELL }} />
                  }
                  const description =
                    day.avg === null
                      ? t('heatmap.dayNoEntry', { date: formatKey(day.key, locale) })
                      : t('heatmap.dayAvg', { date: formatKey(day.key, locale), value: day.avg.toFixed(1) })
                  return (
                    <div
                      key={day.key}
                      role="img"
                      title={description}
                      aria-label={description}
                      className={`rounded-sm ${day.avg === null ? 'bg-gray-200 dark:bg-gray-700' : ''}`}
                      style={{
                        width: CELL,
                        height: CELL,
                        backgroundColor: day.avg === null ? undefined : colorFor(day.avg),
                      }}
                    />
                  )
                })}
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-x-4 gap-y-2 mt-3 text-xs text-gray-600 dark:text-gray-300">
        <span className="flex items-center gap-1">
          <span className="inline-block rounded-sm bg-gray-200 dark:bg-gray-700" style={{ width: CELL, height: CELL }} />
          {t('heatmap.noEntry')}
        </span>
        {[1, 2, 3, 4, 5].map((mood) => (
          <span key={mood} className="flex items-center gap-1">
            <span
              className="inline-block rounded-sm"
              style={{ width: CELL, height: CELL, backgroundColor: MOOD_COLORS[mood] }}
            />
            {mood} {t(`mood.label.${mood}`)}
          </span>
        ))}
      </div>
    </div>
  )
}

export default MoodHeatmap