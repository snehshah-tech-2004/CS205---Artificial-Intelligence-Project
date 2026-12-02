import { useRef, useState } from 'react'
import { THEMES, applyAccent, getSavedAccent } from '../utils/theme'
import { useLanguage } from '../i18n/LanguageContext'
import { useDismiss } from '../utils/useDismiss'
import { Icon } from './Icons'

function ThemePicker() {
  const { t } = useLanguage()
  const [accent, setAccent] = useState(getSavedAccent)
  const [open, setOpen] = useState(false)
  const ref = useRef(null)
  useDismiss(ref, open, () => setOpen(false))

  const current = THEMES.find((theme) => theme.id === accent) || THEMES[0]

  const choose = (id) => {
    applyAccent(id)
    setAccent(id)
    setOpen(false)
  }

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        onClick={() => setOpen((value) => !value)}
        aria-expanded={open}
        aria-haspopup="true"
        aria-label={t('header.accent')}
        title={t('header.accent')}
        className="icon-btn"
      >
        <span
          className="h-5 w-5 rounded-full ring-2 ring-white dark:ring-gray-600"
          style={{ backgroundColor: current.swatch }}
        />
        <Icon name="chevron" className="h-4 w-4 opacity-60" />
      </button>

      {open && (
        <div role="group" aria-label={t('header.accent')} className="popover right-0 w-56 animate-pop">
          {THEMES.map((theme) => (
            <button
              key={theme.id}
              type="button"
              onClick={() => choose(theme.id)}
              aria-pressed={accent === theme.id}
              className="flex min-h-[44px] w-full items-center gap-3 rounded-xl px-3 py-2 text-left text-sm font-medium text-gray-800 hover:bg-gray-100 dark:text-gray-100 dark:hover:bg-gray-700"
            >
              <span className="h-5 w-5 rounded-full" style={{ backgroundColor: theme.swatch }} />
              <span className="flex-1">{t(`theme.${theme.id}`)}</span>
              {accent === theme.id && <Icon name="check" className="h-4 w-4 text-indigo-600 dark:text-indigo-300" />}
            </button>
          ))}
        </div>
      )}
    </div>
  )
}

export default ThemePicker