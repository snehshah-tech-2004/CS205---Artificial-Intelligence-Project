import { useLanguage } from '../i18n/LanguageContext'
import { useBreathing } from './BreathingContext'

function BreatheCard() {
  const { t } = useLanguage()
  const openBreathing = useBreathing()

  return (
    <div className="card flex flex-wrap items-center justify-between gap-4">
      <div className="flex min-w-0 items-center gap-3">
        <div
          aria-hidden="true"
          className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-indigo-100 text-2xl dark:bg-indigo-950/60"
        >
          🌬️
        </div>
        <div className="min-w-0">
          <h2 className="text-lg font-bold leading-tight text-gray-900 dark:text-white">{t('breathe.title')}</h2>
          <p className="mt-0.5 text-sm text-gray-500 dark:text-gray-400">{t('breathe.subtitle')}</p>
        </div>
      </div>
      <button type="button" onClick={openBreathing} className="btn-primary">
        {t('breathe.start')}
      </button>
    </div>
  )
}

export default BreatheCard