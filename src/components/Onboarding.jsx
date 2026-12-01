import { useEffect, useRef, useState } from 'react'
import { useLanguage } from '../i18n/LanguageContext'

const STEP_COUNT = 4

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
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="onboarding-title"
        aria-describedby="onboarding-body"
        onKeyDown={handleKeyDown}
        className="w-full max-w-md rounded-lg bg-white p-6 shadow-xl dark:bg-gray-800"
      >
        <p className="text-sm text-gray-500 dark:text-gray-400 mb-1">
          {t('tour.step', { current: step + 1, total: STEP_COUNT })}
        </p>
        <h2 id="onboarding-title" className="text-2xl font-semibold text-gray-800 dark:text-gray-100 mb-3">
          {t(`tour.${step + 1}.title`)}
        </h2>
        <p id="onboarding-body" className="text-gray-600 dark:text-gray-300 mb-6">
          {t(`tour.${step + 1}.body`)}
        </p>

        <div className="flex items-center justify-between gap-2">
          <button
            onClick={onClose}
            className="min-h-[44px] px-3 text-sm font-medium text-gray-600 hover:text-gray-800 dark:text-gray-300 dark:hover:text-gray-100"
          >
            {t('tour.skip')}
          </button>
          <div className="flex gap-2">
            {step > 0 && (
              <button
                onClick={() => setStep(step - 1)}
                className="min-h-[44px] px-4 rounded-lg font-medium border border-gray-300 text-gray-700 hover:bg-gray-100 dark:border-gray-600 dark:text-gray-200 dark:hover:bg-gray-700 transition-colors"
              >
                {t('tour.back')}
              </button>
            )}
            <button
              data-primary
              onClick={() => (isLast ? onClose() : setStep(step + 1))}
              className="min-h-[44px] px-4 rounded-lg font-medium bg-indigo-600 text-white hover:bg-indigo-700 transition-colors"
            >
              {isLast ? t('tour.start') : t('tour.next')}
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}

export default Onboarding