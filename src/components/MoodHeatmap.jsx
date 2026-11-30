import { useEffect, useMemo, useRef } from 'react'
import { useHealthData } from '../context/HealthDataContext'
import { dailyAverages, formatKey, toKey } from '../utils/analytics'

const MOOD_COLORS = { 1: '#ef4444', 2: '#f97316', 3: '#eab308', 4: '#84cc16', 5: '#22c55e' }
const MOOD_LABELS = { 1: 'Very Low', 2: 'Low', 3: 'Neutral', 4: 'Good', 5: 'Excellent' }
const CELL = 14
const GAP = 3

function colorFor(avg) {
  return MOOD_COLORS[Math.min(5, Math.max(1, Math.round(avg)))]
}

function MoodHeatmap() {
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
      return new Date(year, month - 1, 1).toLocaleDateString([], { month: 'short' })
    })

    const logged = weeks.flat().filter((day) => day && day.avg !== null).length
    return { weeks, labels, logged }
  }, [moodEntries])

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollLeft = scrollRef.current.scrollWidth
    }
  }, [weeks])

  return (
    <div className="bg-white dark:bg-gray-800 rounded-lg shadow-lg p-4 sm:p-6">
      <h2 className="text-2xl font-semibold text-gray-800 dark:text-gray-100 mb-1">Mood calendar</h2>
      <p className="text-sm text-gray-600 dark:text-gray-300 mb-4">
        {logged} {logged === 1 ? 'day' : 'days'} logged in the last year. Hover a square to see the day.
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
                {week.map((day, j) =>
                  day ? (
                    <div
                      key={day.key}
                      role="img"
                      title={
                        day.avg === null
                          ? `${formatKey(day.key)}: no entry`
                          : `${formatKey(day.key)}: average mood ${day.avg.toFixed(1)}`
                      }
                      aria-label={
                        day.avg === null
                          ? `${formatKey(day.key)}: no entry`
                          : `${formatKey(day.key)}: average mood ${day.avg.toFixed(1)}`
                      }
                      className={`rounded-sm ${day.avg === null ? 'bg-gray-200 dark:bg-gray-700' : ''}`}
                      style={{
                        width: CELL,
                        height: CELL,
                        backgroundColor: day.avg === null ? undefined : colorFor(day.avg),
                      }}
                    />
                  ) : (
                    <div key={`empty-${j}`} style={{ width: CELL, height: CELL }} />
                  )
                )}
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-x-4 gap-y-2 mt-3 text-xs text-gray-600 dark:text-gray-300">
        <span className="flex items-center gap-1">
          <span className="inline-block rounded-sm bg-gray-200 dark:bg-gray-700" style={{ width: CELL, height: CELL }} />
          No entry
        </span>
        {[1, 2, 3, 4, 5].map((mood) => (
          <span key={mood} className="flex items-center gap-1">
            <span
              className="inline-block rounded-sm"
              style={{ width: CELL, height: CELL, backgroundColor: MOOD_COLORS[mood] }}
            />
            {mood} {MOOD_LABELS[mood]}
          </span>
        ))}
      </div>
    </div>
  )
}

export default MoodHeatmap