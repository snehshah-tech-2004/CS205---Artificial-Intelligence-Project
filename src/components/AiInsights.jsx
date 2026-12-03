import { useState } from 'react'
import { auth } from '../firebase'
import { useHealthData } from '../context/HealthDataContext'
import { useLanguage } from '../i18n/LanguageContext'
import { dayNumber, parseDate, toKey } from '../utils/analytics'
import { CardHeader } from './Ui'

const DAYS = 30

const num = (value) => (Number.isFinite(Number(value)) ? Number(value) : 0)
const avg = (list) => list.reduce((sum, value) => sum + value, 0) / list.length

function buildSummary({ moodEntries, sleepEntries, waterEntries, exerciseEntries, mealEntries, waterGoal }) {
  const todayNum = dayNumber(toKey(new Date()))
  const days = {}

  const add = (entries, apply) => {
    entries.forEach((entry) => {
      if (typeof entry.date !== 'string') return
      const key = toKey(parseDate(entry.date))
      const age = todayNum - dayNumber(key)
      if (!Number.isFinite(age) || age < 0 || age >= DAYS) return
      days[key] = days[key] || { mood: [], sleep: [], quality: [], water: 0, exercise: 0, food: 0, tags: new Set() }
      apply(days[key], entry)
    })
  }

  add(moodEntries, (d, e) => {
    if (Number.isFinite(e.mood)) d.mood.push(e.mood)
    if (Array.isArray(e.tags)) e.tags.forEach((tag) => d.tags.add(tag))
  })
  add(sleepEntries, (d, e) => {
    if (Number.isFinite(e.hours)) d.sleep.push(e.hours)
    if (Number.isFinite(e.quality)) d.quality.push(e.quality)
  })
  add(waterEntries, (d, e) => { d.water += num(e.ml) })
  add(exerciseEntries, (d, e) => { d.exercise += num(e.duration ?? e.minutes) })
  add(mealEntries, (d, e) => { d.food += num(e.calories) })

  const keys = Object.keys(days).sort()
  if (keys.length === 0) return null

  const lines = keys.map((key) => {
    const d = days[key]
    const parts = []
    if (d.mood.length) parts.push(`mood ${avg(d.mood).toFixed(1)}/5`)
    if (d.sleep.length) {
      parts.push(`sleep ${avg(d.sleep).toFixed(1)}h${d.quality.length ? ` (quality ${avg(d.quality).toFixed(1)}/5)` : ''}`)
    }
    if (d.water) parts.push(`water ${d.water}ml`)
    if (d.exercise) parts.push(`exercise ${d.exercise}min`)
    if (d.food) parts.push(`food ${d.food}kcal`)
    if (d.tags.size) parts.push(`activities ${[...d.tags].join('/')}`)
    return `${key}: ${parts.join(', ') || 'no data'}`
  })

  return `Days with data: ${keys.length} of ${DAYS}. Daily water goal: ${waterGoal} ml.\n${lines.join('\n')}`
}

function AiInsights() {
  const { t, language } = useLanguage()
  const health = useHealthData()
  const [status, setStatus] = useState('idle')
  const [text, setText] = useState('')
  const [errorKey, setErrorKey] = useState('')

  const generate = async () => {
    const summary = buildSummary(health)
    if (!summary) {
      setErrorKey('insights.errNoData')
      setStatus('error')
      return
    }

    setStatus('loading')
    setErrorKey('')
    try {
      const idToken = await auth.currentUser?.getIdToken()
      if (!idToken) {
        setErrorKey('insights.errSignin')
        setStatus('error')
        return
      }

      const res = await fetch('/api/insights', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ idToken, summary, language }),
      })

      if (res.status === 401) throw new Error('signin')
      if (res.status === 429) throw new Error('limit')
      if (!res.ok) throw new Error('generic')

      const data = await res.json()
      setText(data.text)
      setStatus('done')
    } catch (err) {
      setErrorKey(
        err.message === 'signin' ? 'insights.errSignin' : err.message === 'limit' ? 'insights.errLimit' : 'insights.errGeneric'
      )
      setStatus('error')
    }
  }

  return (
    <div className="card">
      <CardHeader emoji="✨" title={t('insights.title')} subtitle={t('insights.intro')} />

      <button type="button" onClick={generate} disabled={status === 'loading'} className="btn-primary">
        {status === 'done' ? t('insights.refresh') : t('insights.generate')}
      </button>

      {status === 'loading' && (
        <p aria-live="polite" className="mt-4 text-sm text-gray-600 dark:text-gray-300">
          {t('insights.loading')}
        </p>
      )}

      {status === 'error' && (
        <p role="alert" className="mt-4 text-sm text-amber-700 dark:text-amber-300">
          {t(errorKey)}
        </p>
      )}

      {status === 'done' && (
        <div className="mt-4 p-4 rounded-lg bg-indigo-50 text-indigo-900 dark:bg-indigo-950/50 dark:text-indigo-100">
          <p className="whitespace-pre-wrap break-words text-sm">{text}</p>
          <p className="mt-3 text-xs text-gray-500 dark:text-gray-400">{t('insights.disclaimer')}</p>
        </div>
      )}
    </div>
  )
}

export default AiInsights