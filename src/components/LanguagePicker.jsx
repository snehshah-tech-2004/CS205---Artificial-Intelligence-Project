import { LANGUAGES } from '../i18n/translations'
import { useLanguage } from '../i18n/LanguageContext'

function LanguagePicker() {
  const { language, setLanguage, t } = useLanguage()

  return (
    <select
      value={language}
      onChange={(e) => setLanguage(e.target.value)}
      aria-label={t('header.language')}
      className="min-h-[44px] px-3 py-2 rounded-lg border border-gray-300 bg-white text-gray-800 font-medium dark:border-gray-600 dark:bg-gray-800 dark:text-gray-100"
    >
      {LANGUAGES.map((option) => (
        <option key={option.code} value={option.code}>
          {option.label}
        </option>
      ))}
    </select>
  )
}

export default LanguagePicker