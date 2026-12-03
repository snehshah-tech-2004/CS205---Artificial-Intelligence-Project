import { useMemo, useState } from 'react'
import { useHealthData } from '../context/HealthDataContext'
import { useLanguage } from '../i18n/LanguageContext'
import { parseDate } from '../utils/analytics'
import { MOOD_EMOJI, moodEmoji } from '../utils/moods'
import { CardHeader, DeleteButton, EmptyState, EntryRow } from './Ui'
import TagChips from './TagChips'

const NOTE_MAX = 500

function HistoryView() {
  const { t, locale } = useLanguage()
  const { moodEntries, deleteMoodEntry, updateMoodEntry } = useHealthData()
  const [editingId, setEditingId] = useState(null)
  const [editText, setEditText] = useState('')
  const [filter, setFilter] = useState(null)

  const sortedEntries = useMemo(() => {
    return [...moodEntries]
      .filter((entry) => filter === null || entry.mood === filter)
      .sort((a, b) => b.id - a.id)
  }, [moodEntries, filter])

  const groupedByDate = useMemo(() => {
    const grouped = {}
    sortedEntries.forEach((entry) => {
      if (!grouped[entry.date]) {
        grouped[entry.date] = []
      }
      grouped[entry.date].push(entry)
    })
    return grouped
  }, [sortedEntries])

  const startEdit = (entry) => {
    setEditingId(entry.id)
    setEditText(entry.note || '')
  }

  const saveEdit = (id) => {
    updateMoodEntry(id, { note: editText.trim() })
    setEditingId(null)
  }

  const formatDate = (value) => {
    const date = parseDate(value)
    return Number.isNaN(date.getTime())
      ? value
      : date.toLocaleDateString(locale, { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' })
  }

  const chipClass = (active) =>
    `inline-flex min-h-[44px] items-center justify-center rounded-xl border px-4 text-sm font-semibold transition-colors ${
      active
        ? 'border-indigo-600 bg-indigo-600 text-white'
        : 'border-gray-200 bg-white text-gray-700 hover:bg-gray-50 dark:border-white/10 dark:bg-gray-800 dark:text-gray-200 dark:hover:bg-gray-700'
    }`

  const dates = Object.keys(groupedByDate).sort((a, b) => parseDate(b) - parseDate(a))

  return (
    <div className="card">
      <CardHeader emoji="🕘" title={t('history.title')} />

      {moodEntries.length > 0 && (
        <div className="mb-6 flex flex-wrap gap-2">
          <button type="button" onClick={() => setFilter(null)} aria-pressed={filter === null} className={chipClass(filter === null)}>
            {t('history.filterAll')}
          </button>
          {[5, 4, 3, 2, 1].map((mood) => (
            <button
              key={mood}
              type="button"
              onClick={() => setFilter(filter === mood ? null : mood)}
              aria-pressed={filter === mood}
              aria-label={t(`mood.label.${mood}`)}
              title={t(`mood.label.${mood}`)}
              className={chipClass(filter === mood)}
            >
              <span aria-hidden="true" className="text-xl">{MOOD_EMOJI[mood]}</span>
            </button>
          ))}
        </div>
      )}

      {dates.length === 0 ? (
        <EmptyState emoji="🌱" text={t('history.empty')} />
      ) : (
        <div className="space-y-8">
          {dates.map((date) => {
            const entries = groupedByDate[date]
            const valid = entries.filter((entry) => Number.isFinite(entry.mood))
            const average = valid.length ? valid.reduce((sum, entry) => sum + entry.mood, 0) / valid.length : null

            return (
              <section key={date}>
                <div className="mb-3 flex items-center gap-3">
                  {average !== null && (
                    <span aria-hidden="true" className="flex h-9 w-9 items-center justify-center rounded-full bg-indigo-100 text-xl dark:bg-indigo-950/60">
                      {moodEmoji(average)}
                    </span>
                  )}
                  <h3 className="text-base font-bold text-gray-900 dark:text-white">{formatDate(date)}</h3>
                  <div className="h-px flex-1 bg-black/5 dark:bg-white/10" />
                </div>

                <div className="space-y-2">
                  {entries.map((entry) => (
                    <EntryRow
                      key={entry.id}
                      icon={MOOD_EMOJI[entry.mood]}
                      title={`${entry.mood} – ${t(`mood.label.${entry.mood}`)}`}
                      meta={entry.time}
                      actions={
                        <>
                          <button
                            type="button"
                            onClick={() => startEdit(entry)}
                            className="min-h-[44px] rounded-xl px-3 text-sm font-semibold text-indigo-600 hover:bg-indigo-50 dark:text-indigo-300 dark:hover:bg-indigo-950/50"
                          >
                            {entry.note ? t('mood.editNote') : t('mood.addNote')}
                          </button>
                          <DeleteButton
                            onClick={() => {
                              if (window.confirm(t('mood.deleteConfirm'))) {
                                deleteMoodEntry(entry.id)
                              }
                            }}
                          />
                        </>
                      }
                    >
                      <TagChips tags={entry.tags} />
                      {editingId === entry.id ? (
                        <div className="mt-3">
                          <textarea
                            value={editText}
                            onChange={(e) => setEditText(e.target.value)}
                            maxLength={NOTE_MAX}
                            rows={3}
                            aria-label={t('mood.editNoteLabel')}
                            className="field"
                          />
                          <div className="mt-2 flex gap-2">
                            <button type="button" onClick={() => saveEdit(entry.id)} className="btn-primary">
                              {t('common.save')}
                            </button>
                            <button type="button" onClick={() => setEditingId(null)} className="btn-ghost">
                              {t('common.cancel')}
                            </button>
                          </div>
                        </div>
                      ) : (
                        entry.note && (
                          <p className="mt-3 whitespace-pre-wrap break-words rounded-xl bg-white/70 px-3 py-2 text-sm text-gray-700 dark:bg-white/5 dark:text-gray-200">
                            {entry.note}
                          </p>
                        )
                      )}
                    </EntryRow>
                  ))}
                </div>
              </section>
            )
          })}
        </div>
      )}
    </div>
  )
}

export default HistoryView