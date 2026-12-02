import { useState } from 'react'
import { useHealthData } from '../context/HealthDataContext'
import { useLanguage } from '../i18n/LanguageContext'
import { dayNumber, parseDate, toKey } from '../utils/analytics'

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
    <div className="bg-white dark:bg-gray-800 rounded-lg shadow-lg p-4 sm:p-6">
      <h2 className="text-2xl font-semibold text-gray-800 dark:text-gray-100 mb-1">{t('share.title')}</h2>
      <p className="text-sm text-gray-600 dark:text-gray-300 mb-4">{t('share.intro')}</p>

      <button
        onClick={handleShare}
        className="min-h-[44px] px-4 rounded-lg font-medium bg-indigo-600 text-white hover:bg-indigo-700 transition-colors"
      >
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