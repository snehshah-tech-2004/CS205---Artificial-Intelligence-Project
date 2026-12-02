import { useRef, useState } from 'react'
import { LANGUAGES } from '../i18n/translations'
import { useLanguage } from '../i18n/LanguageContext'
import { useDismiss } from '../utils/useDismiss'
import { Icon } from './Icons'

function LanguagePicker() {
  const { language, setLanguage, t } = useLanguage()
  const [open, setOpen] = useState(false)
  const ref = useRef(null)
  useDismiss(ref, open, () => setOpen(false))

  const current = LANGUAGES.find((option) => option.code === language) || LANGUAGES[0]

  const choose = (code) => {
    setLanguage(code)
    setOpen(false)
  }

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        onClick={() => setOpen((value) => !value)}
        aria-expanded={open}
        aria-haspopup="true"
        aria-label={t('header.language')}
        title={t('header.language')}
        className="icon-btn"
      >
        <Icon name="globe" className="h-5 w-5" />
        <span className="hidden sm:inline">{current.label}</span>
        <Icon name="chevron" className="h-4 w-4 opacity-60" />
      </button>

      {open && (
        <div role="group" aria-label={t('header.language')} className="popover right-0 w-48 animate-pop">
          {LANGUAGES.map((option) => (
            <button
              key={option.code}
              type="button"
              onClick={() => choose(option.code)}
              aria-pressed={language === option.code}
              className="flex min-h-[44px] w-full items-center gap-3 rounded-xl px-3 py-2 text-left text-sm font-medium text-gray-800 hover:bg-gray-100 dark:text-gray-100 dark:hover:bg-gray-700"
            >
              <span className="flex-1">{option.label}</span>
              {language === option.code && <Icon name="check" className="h-4 w-4 text-indigo-600 dark:text-indigo-300" />}
            </button>
          ))}
        </div>
      )}
    </div>
  )
}

export default LanguagePicker