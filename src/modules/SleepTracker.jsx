import { useState } from 'react'
import { useHealthData } from '../context/HealthDataContext'
import { useLanguage } from '../i18n/LanguageContext'
import { getTodayFormatted } from '../utils/helpers'
import { useToast } from '../components/Toast'
import { CardHeader, DeleteButton, EmptyState, EntryRow, ErrorText, ShowMore } from '../components/Ui'

const LIMIT = 3

function calcHours(bedtime, wakeTime) {
  const [bh, bm] = bedtime.split(':').map(Number)
  const [wh, wm] = wakeTime.split(':').map(Number)
  const minutes = (wh * 60 + wm - (bh * 60 + bm) + 1440) % 1440
  return minutes / 60
}

function SleepTracker() {
  const { t } = useLanguage()
  const toast = useToast()
  const { sleepEntries, addSleepEntry, deleteSleepEntry } = useHealthData()
  const [bedtime, setBedtime] = useState('23:00')
  const [wakeTime, setWakeTime] = useState('07:00')
  const [quality, setQuality] = useState(null)
  const [error, setError] = useState('')
  const [expanded, setExpanded] = useState(false)

  const hours = bedtime && wakeTime ? calcHours(bedtime, wakeTime) : 0

  const handleSubmit = () => {
    if (!bedtime || !wakeTime) {
      setError('sleep.errTimes')
      return
    }
    if (hours === 0) {
      setError('sleep.errSame')
      return
    }
    if (!quality) {
      setError('sleep.errQuality')
      return
    }

    const now = new Date()
    addSleepEntry({
      id: Date.now(),
      bedtime,
      wakeTime,
      hours: Number(hours.toFixed(1)),
      quality,
      timestamp: now.toISOString(),
      date: getTodayFormatted(),
      time: now.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' }),
    })
    setQuality(null)
    setError('')
    toast(t('toast.sleep'))
  }

  const sorted = [...sleepEntries].sort((a, b) => b.id - a.id)
  const visible = expanded ? sorted : sorted.slice(0, LIMIT)

  return (
    <div className="card">
      <CardHeader emoji="😴" title={t('sleep.title')} subtitle={t('sleep.intro')} />

      <div className="mb-4 grid grid-cols-2 gap-3">
        <label className="block">
          <span className="field-label">{t('sleep.bedtime')}</span>
          <input type="time" value={bedtime} onChange={(e) => setBedtime(e.target.value)} className="field" />
        </label>
        <label className="block">
          <span className="field-label">{t('sleep.wake')}</span>
          <input type="time" value={wakeTime} onChange={(e) => setWakeTime(e.target.value)} className="field" />
        </label>
      </div>

      <p className="mb-4 rounded-2xl bg-indigo-50 px-4 py-3 text-lg font-bold text-indigo-700 dark:bg-indigo-950/50 dark:text-indigo-200">
        {t('sleep.hours', { hours: hours.toFixed(1) })}
      </p>

      <p className="field-label">{t('sleep.quality')}</p>
      <div className="mb-4 grid grid-cols-5 gap-2">
        {[1, 2, 3, 4, 5].map((q) => (
          <button
            key={q}
            type="button"
            onClick={() => setQuality(q)}
            aria-pressed={quality === q}
            className={`flex min-h-[64px] flex-col items-center justify-center gap-0.5 rounded-2xl border-2 px-0.5 py-2 transition-all ${
              quality === q
                ? 'scale-105 border-indigo-500 bg-indigo-50 shadow-md dark:bg-indigo-950/60'
                : 'border-transparent bg-gray-50 hover:bg-gray-100 dark:bg-white/5 dark:hover:bg-white/10'
            }`}
          >
            <span className="text-lg font-extrabold text-gray-900 dark:text-white">{q}</span>
            <span className="text-[10px] font-semibold leading-tight text-gray-600 dark:text-gray-300 sm:text-xs">
              {t(`sleep.q.${q}`)}
            </span>
          </button>
        ))}
      </div>

      {error && <ErrorText>{t(error)}</ErrorText>}

      <button type="button" onClick={handleSubmit} className="btn-primary mb-6 w-full">
        {t('sleep.save')}
      </button>

      <div className="space-y-2">
        {sleepEntries.length === 0 ? (
          <EmptyState emoji="🌙" text={t('sleep.empty')} />
        ) : (
          <>
            {visible.map((entry) => (
              <EntryRow
                key={entry.id}
                icon="🌙"
                title={t('sleep.entry', { hours: entry.hours, quality: t(`sleep.q.${entry.quality}`) })}
                meta={`${entry.bedtime} → ${entry.wakeTime} • ${entry.date}`}
                actions={
                  <DeleteButton
                    onClick={() => {
                      if (window.confirm(t('sleep.deleteConfirm'))) {
                        deleteSleepEntry(entry.id)
                      }
                    }}
                  />
                }
              />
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

export default SleepTracker