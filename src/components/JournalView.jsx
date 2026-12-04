import { useMemo, useState } from 'react'
import { useHealthData } from '../context/HealthDataContext'
import { useLanguage } from '../i18n/LanguageContext'
import { dailyAverages, parseDate, toKey, toKeys } from '../utils/analytics'
import { getTodayFormatted } from '../utils/helpers'
import { MOOD_EMOJI, moodEmoji } from '../utils/moods'
import { moodColor } from '../utils/moodColors'
import { Icon } from './Icons'
import { CardHeader } from './Ui'
import DayDetail from './DayDetail'
import TagChips from './TagChips'

const pad = (n) => String(n).padStart(2, '0')
const DOT_COLORS = { sleep: '#6366f1', water: '#06b6d4', exercise: '#f97316', meals: '#eab308', doses: '#a855f7' }
const DOT_KEYS = ['sleep', 'water', 'exercise', 'meals', 'doses']

function JournalView() {
  const { t, locale, language } = useLanguage()
  const { moodEntries, sleepEntries, waterEntries, exerciseEntries, mealEntries, doseLogs } = useHealthData()
  const [cursor, setCursor] = useState(() => {
    const now = new Date()
    return { year: now.getFullYear(), month: now.getMonth() }
  })
  const [selected, setSelected] = useState(getTodayFormatted)
  const [query, setQuery] = useState('')
  const [moodFilter, setMoodFilter] = useState(null)

  const { year, month } = cursor
  const now = new Date()
  const todayMidnight = new Date(now.getFullYear(), now.getMonth(), now.getDate())
  const todayKey = toKey(todayMidnight)
  const isCurrentMonth = year === now.getFullYear() && month === now.getMonth()

  const maps = useMemo(
    () => ({
      moodByDay: dailyAverages(moodEntries, 'mood'),
      sets: {
        sleep: new Set(toKeys(sleepEntries)),
        water: new Set(toKeys(waterEntries)),
        exercise: new Set(toKeys(exerciseEntries)),
        meals: new Set(toKeys(mealEntries)),
        doses: new Set(toKeys(doseLogs)),
      },
    }),
    [moodEntries, sleepEntries, waterEntries, exerciseEntries, mealEntries, doseLogs]
  )

  const weekdays = Array.from({ length: 7 }, (_, i) =>
    new Date(2023, 0, 1 + i).toLocaleDateString(locale, { weekday: 'narrow' })
  )
  const monthLabel = new Date(year, month, 1).toLocaleDateString(locale, { month: 'long', year: 'numeric' })
  const firstWeekday = new Date(year, month, 1).getDay()
  const daysInMonth = new Date(year, month + 1, 0).getDate()
  const prefix = `${year}-${pad(month + 1)}-`

  const monthMoods = Object.entries(maps.moodByDay).filter(([key]) => key.startsWith(prefix))
  const monthAvg = monthMoods.length ? monthMoods.reduce((sum, [, value]) => sum + value, 0) / monthMoods.length : null

  const goToMonth = (delta) => {
    const next = new Date(year, month + delta, 1)
    setCursor({ year: next.getFullYear(), month: next.getMonth() })
  }

  const goToday = () => {
    setCursor({ year: now.getFullYear(), month: now.getMonth() })
    setSelected(getTodayFormatted())
  }

  const q = query.trim().toLowerCase()
  const searching = q.length >= 2 || moodFilter !== null

  const results = useMemo(() => {
    if (!searching) return []
    return moodEntries
      .filter((entry) => {
        if (moodFilter !== null && entry.mood !== moodFilter) return false
        if (q.length < 2) return true
        const note = (entry.note || '').toLowerCase()
        const tagText = (entry.tags || []).map((id) => t(`tag.${id}`).toLowerCase()).join(' ')
        const label = t(`mood.label.${entry.mood}`).toLowerCase()
        return note.includes(q) || tagText.includes(q) || label.includes(q)
      })
      .sort((a, b) => b.id - a.id)
      .slice(0, 50)
  }, [moodEntries, q, moodFilter, searching, language])

  const openEntry = (entry) => {
    const date = parseDate(entry.date)
    if (!Number.isNaN(date.getTime())) setCursor({ year: date.getFullYear(), month: date.getMonth() })
    setSelected(entry.date)
    setQuery('')
    setMoodFilter(null)
  }

  const chipClass = (active) =>
    `inline-flex min-h-[44px] items-center justify-center rounded-xl border px-4 text-sm font-semibold transition-colors ${
      active
        ? 'border-indigo-600 bg-indigo-600 text-white'
        : 'border-gray-200 bg-white text-gray-700 hover:bg-gray-50 dark:border-white/10 dark:bg-gray-800 dark:text-gray-200 dark:hover:bg-gray-700'
    }`

  const cells = []
  for (let i = 0; i < firstWeekday; i += 1) cells.push(<div key={`blank-${i}`} />)

  for (let d = 1; d <= daysInMonth; d += 1) {
    const key = `${prefix}${pad(d)}`
    const dateStr = `${month + 1}/${d}/${year}`
    const cellDate = new Date(year, month, d)
    const future = cellDate > todayMidnight
    const avg = key in maps.moodByDay ? maps.moodByDay[key] : null
    const isSelected = selected === dateStr
    const isToday = key === todayKey
    const label =
      cellDate.toLocaleDateString(locale, { weekday: 'long', month: 'long', day: 'numeric' }) +
      (avg === null ? '' : `: ${avg.toFixed(1)} / 5`)

    cells.push(
      <button
        key={key}
        type="button"
        disabled={future}
        onClick={() => setSelected(dateStr)}
        aria-pressed={isSelected}
        aria-label={label}
        title={label}
        className={`relative flex aspect-square w-full flex-col items-center justify-center rounded-xl border-2 text-xs font-semibold transition-all ${
          future ? 'cursor-default opacity-35' : 'hover:scale-105'
        } ${avg === null ? 'bg-gray-50 dark:bg-white/5' : ''} ${
          isSelected
            ? 'border-indigo-500 shadow-md'
            : isToday
              ? 'border-indigo-300 dark:border-indigo-400/60'
              : 'border-transparent'
        }`}
        style={avg === null ? undefined : { backgroundColor: `${moodColor(avg)}33` }}
      >
        <span className={isToday ? 'font-extrabold text-indigo-700 dark:text-indigo-300' : 'text-gray-700 dark:text-gray-200'}>
          {d}
        </span>
        {avg !== null && <span className="text-base leading-none">{moodEmoji(avg)}</span>}
        <span className="mt-0.5 flex h-1 gap-0.5">
          {DOT_KEYS.filter((name) => maps.sets[name].has(key)).map((name) => (
            <span key={name} className="h-1 w-1 rounded-full" style={{ backgroundColor: DOT_COLORS[name] }} />
          ))}
        </span>
      </button>
    )
  }

  return (
    <div className="space-y-6">
      <div className="card">
        <CardHeader emoji="📖" title={t('journal.title')} subtitle={t('journal.subtitle')} />

        <label htmlFor="journal-search" className="sr-only">
          {t('journal.searchLabel')}
        </label>
        <div className="relative mb-3">
          <Icon name="search" className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
          <input
            id="journal-search"
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={t('journal.search')}
            className="field pl-10 pr-12"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery('')}
              aria-label={t('journal.clearSearch')}
              className="absolute right-1 top-1/2 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-xl text-gray-400 hover:text-gray-700 dark:hover:text-gray-200"
            >
              <Icon name="x" className="h-4 w-4" />
            </button>
          )}
        </div>

        <div className="flex flex-wrap gap-2">
          <button type="button" onClick={() => setMoodFilter(null)} aria-pressed={moodFilter === null} className={chipClass(moodFilter === null)}>
            {t('history.filterAll')}
          </button>
          {[5, 4, 3, 2, 1].map((mood) => (
            <button
              key={mood}
              type="button"
              onClick={() => setMoodFilter(moodFilter === mood ? null : mood)}
              aria-pressed={moodFilter === mood}
              aria-label={t(`mood.label.${mood}`)}
              title={t(`mood.label.${mood}`)}
              className={chipClass(moodFilter === mood)}
            >
              <span aria-hidden="true" className="text-xl">{MOOD_EMOJI[mood]}</span>
            </button>
          ))}
        </div>
      </div>

      {searching && (
        <div className="card animate-fade-up">
          <p className="mb-4 text-sm font-bold text-gray-900 dark:text-white">
            {t('journal.results', { n: results.length })}
          </p>
          {results.length === 0 ? (
            <p className="py-6 text-center text-sm text-gray-500 dark:text-gray-400">{t('journal.noResults')}</p>
          ) : (
            <ul className="space-y-2">
              {results.map((entry) => {
                const date = parseDate(entry.date)
                const dateText = Number.isNaN(date.getTime())
                  ? entry.date
                  : date.toLocaleDateString(locale, { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' })
                return (
                  <li key={entry.id}>
                    <button
                      type="button"
                      onClick={() => openEntry(entry)}
                      className="flex w-full items-start gap-3 rounded-2xl border border-black/5 bg-gray-50/70 p-3 text-left hover:bg-indigo-50 dark:border-white/10 dark:bg-white/5 dark:hover:bg-indigo-950/40"
                    >
                      <span aria-hidden="true" className="text-2xl leading-none">{MOOD_EMOJI[entry.mood]}</span>
                      <span className="min-w-0 flex-1">
                        <span className="block text-xs font-semibold text-gray-500 dark:text-gray-400">
                          {dateText} · {entry.time}
                        </span>
                        {entry.note && (
                          <span className="mt-0.5 block line-clamp-2 break-words text-sm text-gray-800 dark:text-gray-100">
                            {entry.note}
                          </span>
                        )}
                        <TagChips tags={entry.tags} />
                      </span>
                    </button>
                  </li>
                )
              })}
            </ul>
          )}
        </div>
      )}

      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)]">
        <div className="card">
          <div className="mb-4 flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={() => goToMonth(-1)}
              aria-label={t('journal.prev')}
              className="flex h-11 w-11 items-center justify-center rounded-xl text-gray-600 hover:bg-gray-100 dark:text-gray-300 dark:hover:bg-white/10"
            >
              <Icon name="chevronLeft" />
            </button>
            <div className="min-w-0 text-center">
              <h2 className="truncate text-lg font-extrabold capitalize text-gray-900 dark:text-white">{monthLabel}</h2>
              <p className="text-xs text-gray-500 dark:text-gray-400">
                {monthMoods.length === 0
                  ? t('journal.monthEmpty')
                  : t('journal.monthSummary', { days: monthMoods.length, avg: monthAvg.toFixed(1) })}
              </p>
            </div>
            <button
              type="button"
              onClick={() => goToMonth(1)}
              disabled={isCurrentMonth}
              aria-label={t('journal.next')}
              className="flex h-11 w-11 items-center justify-center rounded-xl text-gray-600 hover:bg-gray-100 disabled:opacity-30 dark:text-gray-300 dark:hover:bg-white/10"
            >
              <Icon name="chevronRight" />
            </button>
          </div>

          <div className="mb-2 grid grid-cols-7 gap-1.5 text-center text-[11px] font-bold uppercase text-gray-400">
            {weekdays.map((name, index) => (
              <span key={index}>{name}</span>
            ))}
          </div>
          <div className="grid grid-cols-7 gap-1.5">{cells}</div>

          <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap gap-x-3 gap-y-1 text-[11px] text-gray-500 dark:text-gray-400">
              {DOT_KEYS.map((name) => (
                <span key={name} className="inline-flex items-center gap-1">
                  <span className="h-2 w-2 rounded-full" style={{ backgroundColor: DOT_COLORS[name] }} />
                  {t(`day.${name === 'doses' ? 'doses' : name}`)}
                </span>
              ))}
            </div>
            <button type="button" onClick={goToday} className="btn-ghost !min-h-[40px] !px-3 text-sm">
              {t('journal.today')}
            </button>
          </div>
        </div>

        <DayDetail date={selected} />
      </div>
    </div>
  )
}

export default JournalView