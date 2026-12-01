import { useState } from 'react'
import { THEMES, applyAccent, getSavedAccent } from '../utils/theme'
import { useLanguage } from '../i18n/LanguageContext'

function ThemePicker() {
  const { t } = useLanguage()
  const [accent, setAccent] = useState(getSavedAccent)

  const choose = (id) => {
    applyAccent(id)
    setAccent(id)
  }

  return (
    <div role="group" aria-label={t('header.accent')} className="flex items-center">
      {THEMES.map((theme) => (
        <button
          key={theme.id}
          type="button"
          onClick={() => choose(theme.id)}
          aria-label={t(`theme.${theme.id}`)}
          aria-pressed={accent === theme.id}
          title={t(`theme.${theme.id}`)}
          className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-lg"
        >
          <span
            className={`flex h-7 w-7 items-center justify-center rounded-full border-2 text-sm text-white ${
              accent === theme.id ? 'border-gray-800 dark:border-white' : 'border-transparent'
            }`}
            style={{ backgroundColor: theme.swatch }}
          >
            {accent === theme.id && <span aria-hidden="true">✓</span>}
          </span>
        </button>
      ))}
    </div>
  )
}

export default ThemePicker