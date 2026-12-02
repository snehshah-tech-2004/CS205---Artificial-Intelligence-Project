import { useEffect, useRef, useState } from 'react'
import { useLanguage } from '../i18n/LanguageContext'

const STEP_COUNT = 4
const STEP_EMOJI = ['👋', '📝', '📈', '🔒']

function Onboarding({ onClose }) {
  const { t } = useLanguage()
  const [step, setStep] = useState(0)
  const dialogRef = useRef(null)
  const opener = useRef(document.activeElement)
  const isLast = step === STEP_COUNT - 1

  useEffect(() => {
    dialogRef.current.querySelector('[data-primary]').focus()
  }, [step])

  useEffect(() => {
    const previous = opener.current
    return () => previous?.focus?.()
  }, [])

  const handleKeyDown = (e) => {
    if (e.key === 'Escape') {
      onClose()
      return
    }
    if (e.key !== 'Tab') return
    const buttons = dialogRef.current.querySelectorAll('button')
    const first = buttons[0]
    const last = buttons[buttons.length - 1]
    if (e.shiftKey && document.activeElement === first) {
      e.preventDefault()
      last.focus()
    } else if (!e.shiftKey && document.activeElement === last) {
      e.preventDefault()
      first.focus()
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-gray-900/60 p-4 backdrop-blur-sm">
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="onboarding-title"
        aria-describedby="onboarding-body"
        onKeyDown={handleKeyDown}
        className="w-full max-w-md animate-pop overflow-hidden rounded-3xl bg-white shadow-2xl dark:bg-gray-800"
      >
        <div className="flex h-36 items-center justify-center bg-gradient-to-br from-indigo-500 via-indigo-600 to-indigo-800">
          <span key={step} aria-hidden="true" className="animate-pop text-6xl drop-shadow-lg">
            {STEP_EMOJI[step]}
          </span>
        </div>

        <div className="p-6">
          <div className="mb-4 flex items-center justify-between">
            <p className="text-xs font-semibold text-gray-500 dark:text-gray-400">
              {t('tour.step', { current: step + 1, total: STEP_COUNT })}
            </p>
            <div className="flex gap-1.5" aria-hidden="true">
              {Array.from({ length: STEP_COUNT }, (_, i) => (
                <span
                  key={i}
                  className={`h-1.5 rounded-full transition-all ${
                    i === step ? 'w-6 bg-indigo-600' : 'w-1.5 bg-gray-300 dark:bg-gray-600'
                  }`}
                />
              ))}
            </div>
          </div>

          <h2 id="onboarding-title" className="mb-2 text-2xl font-extrabold text-gray-900 dark:text-white">
            {t(`tour.${step + 1}.title`)}
          </h2>
          <p id="onboarding-body" className="mb-6 leading-relaxed text-gray-600 dark:text-gray-300">
            {t(`tour.${step + 1}.body`)}
          </p>

          <div className="flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={onClose}
              className="min-h-[44px] rounded-xl px-3 text-sm font-semibold text-gray-500 hover:text-gray-800 dark:text-gray-400 dark:hover:text-gray-100"
            >
              {t('tour.skip')}
            </button>
            <div className="flex gap-2">
              {step > 0 && (
                <button type="button" onClick={() => setStep(step - 1)} className="btn-ghost">
                  {t('tour.back')}
                </button>
              )}
              <button
                type="button"
                data-primary
                onClick={() => (isLast ? onClose() : setStep(step + 1))}
                className="btn-primary"
              >
                {isLast ? t('tour.start') : t('tour.next')}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

export default Onboarding