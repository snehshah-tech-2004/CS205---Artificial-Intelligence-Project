import { useState } from 'react'
import { LANGUAGES } from '../i18n/translations'
import { useLanguage } from '../i18n/LanguageContext'
import { THEMES, applyAccent, getSavedAccent } from '../utils/theme'
import { Icon } from './Icons'

function MobileSettings({ isDark, onToggleDark, onTour }) {
  const { t, language, setLanguage } = useLanguage()
  const [accent, setAccent] = useState(getSavedAccent)

  const chooseAccent = (id) => {
    applyAccent(id)
    setAccent(id)
  }

  const rowClass =
    'flex min-h-[44px] w-full items-center gap-3 rounded-xl px-3 py-2 text-left text-sm font-medium text-gray-800 hover:bg-gray-100 dark:text-gray-100 dark:hover:bg-gray-700'

  return (
    <div className="pb-2">
      <div className="px-3 pt-2">
        <p className="field-label">{t('header.language')}</p>
        <div className="flex flex-wrap gap-1.5">
          {LANGUAGES.map((option) => (
            <button
              key={option.code}
              type="button"
              onClick={() => setLanguage(option.code)}
              aria-pressed={language === option.code}
              className={`min-h-[44px] rounded-xl border px-3 text-sm font-semibold ${
                language === option.code
                  ? 'border-indigo-600 bg-indigo-600 text-white'
                  : 'border-gray-200 text-gray-700 dark:border-white/10 dark:text-gray-200'
              }`}
            >
              {option.label}
            </button>
          ))}
        </div>
      </div>

      <div className="px-3 pt-3">
        <p className="field-label">{t('header.accent')}</p>
        <div className="flex flex-wrap gap-1">
          {THEMES.map((theme) => (
            <button
              key={theme.id}
              type="button"
              onClick={() => chooseAccent(theme.id)}
              aria-pressed={accent === theme.id}
              aria-label={t(`theme.${theme.id}`)}
              className="flex h-11 w-11 items-center justify-center rounded-xl"
            >
              <span
                className={`flex h-7 w-7 items-center justify-center rounded-full border-2 text-xs text-white ${
                  accent === theme.id ? 'border-gray-900 dark:border-white' : 'border-transparent'
                }`}
                style={{ backgroundColor: theme.swatch }}
              >
                {accent === theme.id && '✓'}
              </span>
            </button>
          ))}
        </div>
      </div>

      <div className="mt-1 px-1">
        <button type="button" onClick={onToggleDark} className={rowClass}>
          <Icon name={isDark ? 'sun' : 'moon'} className="h-4 w-4" />
          {isDark ? t('header.lightMode') : t('header.darkMode')}
        </button>
        <button type="button" onClick={onTour} className={rowClass}>
          <Icon name="help" className="h-4 w-4" />
          {t('header.tour')}
        </button>
      </div>
      <div className="mx-1 mt-1 h-px bg-black/5 dark:bg-white/10" />
    </div>
  )
}

export default MobileSettings