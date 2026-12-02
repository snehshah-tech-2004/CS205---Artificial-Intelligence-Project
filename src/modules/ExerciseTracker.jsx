import { useState } from 'react'
import { useHealthData } from '../context/HealthDataContext'
import { useLanguage } from '../i18n/LanguageContext'
import { getTodayFormatted } from '../utils/helpers'
import { useToast } from '../components/Toast'
import { CardHeader, DeleteButton, EmptyState, EntryRow, ErrorText, ShowMore } from '../components/Ui'

const TYPES = ['Running', 'Walking', 'Cycling', 'Gym', 'Yoga', 'Swimming', 'Other']
const TYPE_EMOJI = {
  Running: '🏃',
  Walking: '🚶',
  Cycling: '🚴',
  Gym: '🏋️',
  Yoga: '🧘',
  Swimming: '🏊',
  Other: '✨',
}
const LIMIT = 3

function ExerciseTracker() {
  const { t } = useLanguage()
  const toast = useToast()
  const { exerciseEntries, addExerciseEntry, deleteExerciseEntry } = useHealthData()
  const [type, setType] = useState(TYPES[0])
  const [duration, setDuration] = useState('')
  const [calories, setCalories] = useState('')
  const [notes, setNotes] = useState('')
  const [error, setError] = useState('')
  const [expanded, setExpanded] = useState(false)

  const weekStart = Date.now() - 7 * 24 * 60 * 60 * 1000
  const weekEntries = exerciseEntries.filter((entry) => entry.id >= weekStart)
  const weekMinutes = weekEntries.reduce((sum, entry) => sum + entry.duration, 0)
  const weekCalories = weekEntries.reduce((sum, entry) => sum + entry.calories, 0)

  const handleSubmit = () => {
    const dur = Number(duration)
    const cal = calories === '' ? 0 : Number(calories)

    if (!Number.isFinite(dur) || dur < 1 || dur > 600) {
      setError('exercise.errDuration')
      return
    }
    if (!Number.isFinite(cal) || cal < 0 || cal > 5000) {
      setError('exercise.errCalories')
      return
    }

    const now = new Date()
    addExerciseEntry({
      id: Date.now(),
      type,
      duration: Math.round(dur),
      calories: Math.round(cal),
      notes: notes.trim(),
      timestamp: now.toISOString(),
      date: getTodayFormatted(),
      time: now.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' }),
    })
    setDuration('')
    setCalories('')
    setNotes('')
    setError('')
    toast(t('toast.exercise'))
  }

  const sorted = [...exerciseEntries].sort((a, b) => b.id - a.id)
  const visible = expanded ? sorted : sorted.slice(0, LIMIT)

  return (
    <div className="card">
      <CardHeader emoji="🏃" title={t('exercise.title')} />

      <p className="mb-4 rounded-2xl bg-indigo-50 px-4 py-3 text-sm font-semibold text-indigo-700 dark:bg-indigo-950/50 dark:text-indigo-200">
        {t('exercise.week', { minutes: weekMinutes, calories: weekCalories })}
      </p>

      <div className="mb-3 grid grid-cols-1 gap-3 sm:grid-cols-3">
        <label className="block">
          <span className="field-label">{t('exercise.type')}</span>
          <select value={type} onChange={(e) => setType(e.target.value)} className="field">
            {TYPES.map((tp) => (
              <option key={tp} value={tp}>{t(`exercise.type.${tp}`)}</option>
            ))}
          </select>
        </label>
        <label className="block">
          <span className="field-label">{t('exercise.duration')}</span>
          <input
            type="number"
            min="1"
            max="600"
            value={duration}
            onChange={(e) => setDuration(e.target.value)}
            className="field"
          />
        </label>
        <label className="block">
          <span className="field-label">{t('exercise.calories')}</span>
          <input
            type="number"
            min="0"
            max="5000"
            value={calories}
            onChange={(e) => setCalories(e.target.value)}
            className="field"
          />
        </label>
      </div>

      <input
        type="text"
        maxLength={200}
        value={notes}
        onChange={(e) => setNotes(e.target.value)}
        placeholder={t('exercise.notesPlaceholder')}
        aria-label={t('exercise.notesLabel')}
        className="field mb-3"
      />

      {error && <ErrorText>{t(error)}</ErrorText>}

      <button type="button" onClick={handleSubmit} className="btn-primary mb-6 w-full">
        {t('exercise.save')}
      </button>

      <div className="space-y-2">
        {exerciseEntries.length === 0 ? (
          <EmptyState emoji="👟" text={t('exercise.empty')} />
        ) : (
          <>
            {visible.map((entry) => (
              <EntryRow
                key={entry.id}
                icon={TYPE_EMOJI[entry.type] || '✨'}
                title={t('exercise.entry', { type: t(`exercise.type.${entry.type}`), duration: entry.duration })}
                meta={t('exercise.entryMeta', { calories: entry.calories, date: entry.date })}
                actions={
                  <DeleteButton
                    onClick={() => {
                      if (window.confirm(t('exercise.deleteConfirm'))) {
                        deleteExerciseEntry(entry.id)
                      }
                    }}
                  />
                }
              >
                {entry.notes && (
                  <p className="mt-2 break-words rounded-xl bg-white/70 px-3 py-2 text-sm text-gray-600 dark:bg-white/5 dark:text-gray-300">
                    {entry.notes}
                  </p>
                )}
              </EntryRow>
            ))}
            <ShowMore
              total={sorted.length}
              limit={LIMIT}
              expanded={expanded}
              onToggle={() => setExpanded((value) => !value)}
            />
          </>
        )}
      </div>
    </div>
  )
}

export default ExerciseTracker