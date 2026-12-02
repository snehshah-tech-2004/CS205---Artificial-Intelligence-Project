import { useState } from 'react'
import { useHealthData } from '../context/HealthDataContext'
import { useLanguage } from '../i18n/LanguageContext'
import { dayNumber, parseDate, toKey } from '../utils/analytics'
import { CardHeader } from './Ui'

const DAYS = 30

function ShareProgress() {
  const { t } = useLanguage()
  const { moodEntries } = useHealthData()
  const [messageKey, setMessageKey] = useState('')
  const [isError, setIsError] = useState(false)

  const handleShare = async () => {
    const todayNum = dayNumber(toKey(new Date()))
    const recent = moodEntries.filter((entry) => {
      if (typeof entry.date !== 'string' || !Number.isFinite(entry.mood)) return false
      const age = todayNum - dayNumber(toKey(parseDate(entry.date)))
      return Number.isFinite(age) && age >= 0 && age < DAYS
    })

    if (recent.length === 0) {
      setMessageKey('share.errNoData')
      setIsError(true)
      return
    }

    const days = new Set(recent.map((entry) => entry.date)).size
    const avg = (recent.reduce((sum, entry) => sum + entry.mood, 0) / recent.length).toFixed(1)
    const text = t('share.text', { days, avg })
    const url = window.location.origin

    try {
      if (navigator.share) {
        await navigator.share({ text, url })
        setMessageKey('')
      } else {
        await navigator.clipboard.writeText(`${text} ${url}`)
        setMessageKey('share.copied')
        setIsError(false)
      }
    } catch (err) {
      if (err.name === 'AbortError') return
      setMessageKey('share.errFailed')
      setIsError(true)
    }
  }

  return (
    <div className="card">
      <CardHeader emoji="🔗" title={t('share.title')} subtitle={t('share.intro')} />

      <button type="button" onClick={handleShare} className="btn-primary">
        {t('share.button')}
      </button>

      {messageKey && (
        <p
          role={isError ? 'alert' : undefined}
          aria-live="polite"
          className={`mt-4 text-sm ${
            isError ? 'text-amber-700 dark:text-amber-300' : 'text-green-700 dark:text-green-300'
          }`}
        >
          {t(messageKey)}
        </p>
      )}
    </div>
  )
}

export default ShareProgress