import { useEffect, useMemo, useRef, useState } from 'react'
import { useHealthData } from '../context/HealthDataContext'
import { useLanguage } from '../i18n/LanguageContext'
import { aiErrorKeys, callApi } from '../utils/api'
import { dayNumber, parseDate, toKey } from '../utils/analytics'
import { CardHeader, EmptyState } from './Ui'

const DAYS = 30
const MAX_NOTES = 40
const ERRORS = { signin: 'notes.errSignin', limit: 'notes.errLimit', generic: 'notes.errGeneric' }
const SENTIMENT_EMOJI = { positive: '😊', mixed: '😐', negative: '😔' }
const TONE_CLASS = {
  positive: 'bg-emerald-50 text-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-300',
  neutral: 'bg-gray-100 text-gray-800 dark:bg-white/10 dark:text-gray-200',
  negative: 'bg-rose-50 text-rose-800 dark:bg-rose-950/40 dark:text-rose-300',
}

function NoteThemes() {
  const { t, language } = useLanguage()
  const { moodEntries } = useHealthData()
  const [stage, setStage] = useState('idle')
  const [result, setResult] = useState(null)
  const [errorKey, setErrorKey] = useState('')
  const abortRef = useRef(null)

  useEffect(() => () => abortRef.current?.abort(), [])

  const notes = useMemo(() => {
    const todayNum = dayNumber(toKey(new Date()))
    let remaining = 10000
    return moodEntries
      .filter((entry) => {
        if (typeof entry.note !== 'string' || !entry.note.trim() || typeof entry.date !== 'string') return false
        if (!Number.isFinite(entry.mood)) return false
        const age = todayNum - dayNumber(toKey(parseDate(entry.date)))
        return Number.isFinite(age) && age >= 0 && age < DAYS
      })
      .sort((a, b) => b.id - a.id)
      .slice(0, MAX_NOTES)
      .flatMap((entry) => {
        const text = entry.note.trim().slice(0, Math.min(300, remaining)).trim()
        if (!text) return []
        remaining -= text.length
        return [{ date: entry.date.slice(0, 12), mood: Math.min(5, Math.max(1, Math.round(entry.mood))), text }]
      })
  }, [moodEntries])

  const send = async () => {
    abortRef.current?.abort()
    const controller = new AbortController()
    abortRef.current = controller

    setStage('loading')
    setErrorKey('')
    try {
      const data = await callApi('/api/notes', { notes, language }, controller.signal)
      setResult({ summary: data.summary, sentiment: data.sentiment, themes: data.themes })
      setStage('done')
    } catch (err) {
      if (err.name === 'AbortError') return
      setErrorKey(aiErrorKeys[err.kind] || ERRORS[err.kind] || 'notes.errGeneric')
      setStage('error')
    }
  }

  const clear = () => {
    abortRef.current?.abort()
    setResult(null)
    setErrorKey('')
    setStage('idle')
  }

  if (notes.length === 0) {
    return (
      <div className="card">
        <CardHeader emoji="🧠" title={t('notes.title')} subtitle={t('notes.subtitle')} />
        <EmptyState emoji="📝" text={t('notes.empty')} />
      </div>
    )
  }

  return (
    <div className="card">
      <CardHeader emoji="🧠" title={t('notes.title')} subtitle={t('notes.subtitle')} />

      <p className="mb-4 text-sm font-semibold text-gray-700 dark:text-gray-200">
        {notes.length === 1 ? t('notes.count1') : t('notes.countN', { n: notes.length })}
      </p>

      {(stage === 'idle' || stage === 'error') && (
        <button type="button" onClick={() => setStage('consent')} className="btn-primary">
          {t('notes.analyze')}
        </button>
      )}

      {stage === 'consent' && (
        <div className="animate-fade-up rounded-2xl bg-sky-50 p-4 dark:bg-sky-950/30">
          <p className="text-sm font-bold text-sky-900 dark:text-sky-200">🔒 {t('notes.consentTitle')}</p>
          <p className="mt-2 break-words text-sm text-sky-900 dark:text-sky-200">{t('notes.consent')}</p>
          <div className="mt-3 flex flex-wrap gap-2">
            <button type="button" onClick={send} className="btn-primary">
              {t('notes.send')}
            </button>
            <button type="button" onClick={() => setStage('idle')} className="btn-ghost">
              {t('notes.cancel')}
            </button>
          </div>
        </div>
      )}

      {stage === 'loading' && (
        <p aria-live="polite" className="text-sm text-gray-600 dark:text-gray-300">
          {t('notes.loading')}
        </p>
      )}

      {stage === 'error' && (
        <p role="alert" className="mt-3 text-sm text-amber-700 dark:text-amber-300">
          {t(errorKey)}
        </p>
      )}

      {stage === 'done' && result && (
        <div>
          <div className="mb-4 flex items-start gap-3 rounded-2xl bg-indigo-50 p-4 dark:bg-indigo-950/50">
            <span aria-hidden="true" className="text-3xl leading-none">
              {SENTIMENT_EMOJI[result.sentiment] || '😐'}
            </span>
            <div className="min-w-0">
              <p className="text-sm font-bold text-indigo-900 dark:text-indigo-100">
                {result.sentiment ? t(`notes.sentiment.${result.sentiment}`) : 'On-device keywords'}
              </p>
              <p className="mt-1 break-words text-sm text-indigo-900 dark:text-indigo-100">{result.summary}</p>
            </div>
          </div>

          <p className="field-label">{t('notes.themes')}</p>
          <div className="mb-4 flex flex-wrap gap-2">
            {result.themes.map((theme) => (
              <span
                key={theme.name}
                className={`inline-flex items-center gap-2 rounded-full px-3.5 py-1.5 text-sm font-semibold ${
                  TONE_CLASS[theme.tone] || TONE_CLASS.neutral
                }`}
              >
                {theme.name}
                <span className="rounded-full bg-black/10 px-2 py-0.5 text-xs font-bold dark:bg-white/15">
                  {theme.count}
                </span>
              </span>
            ))}
          </div>

          <button type="button" onClick={clear} className="btn-ghost">
            {t('notes.clear')}
          </button>
        </div>
      )}

      <p className="mt-4 text-xs text-gray-500 dark:text-gray-400">{t('notes.disclaimer')}</p>
    </div>
  )
}

export default NoteThemes