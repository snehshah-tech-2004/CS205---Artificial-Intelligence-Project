import { useState } from 'react'
import { useHealthData } from '../context/HealthDataContext'
import { useLanguage } from '../i18n/LanguageContext'
import { parseDate } from '../utils/analytics'
import { getDayData } from '../utils/dayData'
import { MOOD_EMOJI, moodEmoji } from '../utils/moods'
import TagChips from './TagChips'
import { CardHeader, DeleteButton, EmptyState, EntryRow } from './Ui'

const NOTE_MAX = 500

function StatChip({ emoji, children }) {
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full bg-indigo-50 px-3 py-1.5 text-sm font-semibold text-indigo-800 dark:bg-indigo-950/60 dark:text-indigo-200">
      <span aria-hidden="true">{emoji}</span>
      {children}
    </span>
  )
}

function DayDetail({ date }) {
  const { t, locale } = useLanguage()
  const health = useHealthData()
  const { deleteMoodEntry, updateMoodEntry } = health
  const [editingId, setEditingId] = useState(null)
  const [editText, setEditText] = useState('')

  const data = getDayData(health, date)
  const parsed = parseDate(date)
  const title = Number.isNaN(parsed.getTime())
    ? date
    : parsed.toLocaleDateString(locale, { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' })

  const hasAnything =
    data.moods.length || data.sleep.length || data.water.length || data.exercise.length || data.meals.length || data.doses.length

  const subtitle = data.avgMood === null ? undefined : `${t('day.avg')}: ${data.avgMood.toFixed(1)} / 5`

  const startEdit = (entry) => {
    setEditingId(entry.id)
    setEditText(entry.note || '')
  }

  const saveEdit = (id) => {
    updateMoodEntry(id, { note: editText.trim() })
    setEditingId(null)
  }

  return (
    <div className="card">
      <CardHeader emoji={data.avgMood === null ? '📅' : moodEmoji(data.avgMood)} title={title} subtitle={subtitle} />

      {!hasAnything ? (
        <EmptyState emoji="🫥" text={t('day.nothing')} />
      ) : (
        <div className="space-y-5">
          <div className="flex flex-wrap gap-2">
            {data.sleepHours > 0 && (
              <StatChip emoji="😴">
                {Number(data.sleepHours.toFixed(1))} {t('unit.h')}
              </StatChip>
            )}
            {data.waterMl > 0 && (
              <StatChip emoji="💧">
                {data.waterMl} {t('unit.ml')}
              </StatChip>
            )}
            {data.exerciseMinutes > 0 && (
              <StatChip emoji="🏃">
                {data.exerciseMinutes} {t('unit.min')}
              </StatChip>
            )}
            {data.calories > 0 && (
              <StatChip emoji="🍽️">
                {data.calories} {t('unit.kcal')}
              </StatChip>
            )}
          </div>

          {data.moods.length > 0 && (
            <div>
              <p className="field-label">{t('day.moods')}</p>
              <div className="space-y-2">
                {data.moods.map((entry) => (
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
            </div>
          )}

          {data.sleep.length > 0 && (
            <div>
              <p className="field-label">{t('day.sleep')}</p>
              <div className="space-y-2">
                {data.sleep.map((entry) => (
                  <EntryRow
                    key={entry.id}
                    icon="🌙"
                    title={t('sleep.entry', { hours: entry.hours, quality: t(`sleep.q.${entry.quality}`) })}
                    meta={`${entry.bedtime} → ${entry.wakeTime}`}
                  />
                ))}
              </div>
            </div>
          )}

          {data.exercise.length > 0 && (
            <div>
              <p className="field-label">{t('day.exercise')}</p>
              <div className="space-y-2">
                {data.exercise.map((entry) => (
                  <EntryRow
                    key={entry.id}
                    icon="🏃"
                    title={t('exercise.entry', { type: t(`exercise.type.${entry.type}`), duration: entry.duration })}
                    meta={entry.notes || `${entry.calories} ${t('unit.kcal')}`}
                  />
                ))}
              </div>
            </div>
          )}

          {data.meals.length > 0 && (
            <div>
              <p className="field-label">{t('day.meals')}</p>
              <div className="space-y-2">
                {data.meals.map((entry) => (
                  <EntryRow
                    key={entry.id}
                    icon="🍽️"
                    title={t('meal.entry', { type: t(`meal.type.${entry.mealType}`), name: entry.name })}
                    meta={t('meal.entryMeta', { calories: entry.calories, time: entry.time })}
                  />
                ))}
              </div>
            </div>
          )}

          {data.doses.length > 0 && (
            <div>
              <p className="field-label">{t('day.doses')}</p>
              <div className="flex flex-wrap gap-2">
                {data.doses.map((dose) => (
                  <span
                    key={dose.id}
                    className="inline-flex items-center gap-1.5 rounded-full bg-purple-50 px-3 py-1.5 text-sm font-semibold text-purple-800 dark:bg-purple-950/40 dark:text-purple-200"
                  >
                    💊 {dose.name} · {dose.time}
                  </span>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  )
}

export default DayDetail