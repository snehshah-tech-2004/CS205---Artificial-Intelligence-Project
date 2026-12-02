import { useState } from 'react'
import { useHealthData } from '../context/HealthDataContext'
import { useLanguage } from '../i18n/LanguageContext'
import { getTodayFormatted } from '../utils/helpers'
import { MOOD_EMOJI } from '../utils/moods'
import { useToast } from '../components/Toast'
import { CardHeader, DeleteButton, EmptyState, EntryRow, ShowMore } from '../components/Ui'

const NOTE_MAX = 500
const LIMIT = 3

function MoodTracker() {
  const { t } = useLanguage()
  const toast = useToast()
  const { moodEntries, addMoodEntry, deleteMoodEntry, updateMoodEntry } = useHealthData()
  const [selectedMood, setSelectedMood] = useState(null)
  const [note, setNote] = useState('')
  const [editingId, setEditingId] = useState(null)
  const [editText, setEditText] = useState('')
  const [expanded, setExpanded] = useState(false)

  const handleSubmit = () => {
    if (!selectedMood) return

    const now = new Date()

    const newEntry = {
      id: Date.now(),
      mood: selectedMood,
      note: note.trim(),
      timestamp: now.toISOString(),
      date: getTodayFormatted(),
      time: now.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' }),
    }

    addMoodEntry(newEntry)
    setSelectedMood(null)
    setNote('')
    toast(t('toast.mood'))
  }

  const startEdit = (entry) => {
    setEditingId(entry.id)
    setEditText(entry.note || '')
  }

  const saveEdit = (id) => {
    updateMoodEntry(id, { note: editText.trim() })
    setEditingId(null)
  }

  const sorted = [...moodEntries].sort((a, b) => b.id - a.id)
  const visible = expanded ? sorted : sorted.slice(0, LIMIT)

  return (
    <div className="card">
      <CardHeader emoji="🙂" title={t('mood.title')} subtitle={t('mood.intro')} />

      <p className="field-label">{t('mood.question')}</p>
      <div className="mb-5 grid grid-cols-5 gap-2">
        {[1, 2, 3, 4, 5].map((mood) => (
          <button
            key={mood}
            type="button"
            onClick={() => setSelectedMood(mood)}
            aria-pressed={selectedMood === mood}
            className={`flex min-h-[76px] flex-col items-center justify-center gap-1 rounded-2xl border-2 px-0.5 py-2 transition-all ${
              selectedMood === mood
                ? 'scale-105 border-indigo-500 bg-indigo-50 shadow-md dark:bg-indigo-950/60'
                : 'border-transparent bg-gray-50 hover:bg-gray-100 dark:bg-white/5 dark:hover:bg-white/10'
            }`}
          >
            <span aria-hidden="true" className="text-3xl leading-none">{MOOD_EMOJI[mood]}</span>
            <span className="text-[10px] font-semibold leading-tight text-gray-600 dark:text-gray-300 sm:text-xs">
              {t(`mood.label.${mood}`)}
            </span>
          </button>
        ))}
      </div>

      <label className="mb-4 block">
        <span className="field-label">{t('mood.note')}</span>
        <textarea
          value={note}
          onChange={(e) => setNote(e.target.value)}
          maxLength={NOTE_MAX}
          rows={3}
          placeholder={t('mood.notePlaceholder')}
          className="field"
        />
        <span className="mt-1 block text-right text-xs text-gray-400">
          {note.length} / {NOTE_MAX}
        </span>
      </label>

      <button type="button" onClick={handleSubmit} disabled={!selectedMood} className="btn-primary mb-6 w-full">
        {t('mood.save')}
      </button>

      <div className="space-y-2">
        {moodEntries.length === 0 ? (
          <EmptyState emoji="🌱" text={t('mood.empty')} />
        ) : (
          <>
            {visible.map((entry) => (
              <EntryRow
                key={entry.id}
                icon={MOOD_EMOJI[entry.mood]}
                title={`${entry.mood} – ${t(`mood.label.${entry.mood}`)}`}
                meta={t('mood.dateAt', { date: entry.date, time: entry.time })}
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

export default MoodTracker