import { createContext, useContext, useEffect, useState } from 'react'
import { LANGUAGES, translations } from './translations'

const KEY = 'language'
const LOCALES = { en: 'en-US', hi: 'hi-IN', gu: 'gu-IN' }
const LanguageContext = createContext()

function detectLanguage() {
  const saved = localStorage.getItem(KEY)
  if (LANGUAGES.some((language) => language.code === saved)) return saved
  const browser = navigator.language.slice(0, 2)
  return LANGUAGES.some((language) => language.code === browser) ? browser : 'en'
}

export function LanguageProvider({ children }) {
  const [language, setLanguage] = useState(detectLanguage)

  useEffect(() => {
    document.documentElement.lang = language
    localStorage.setItem(KEY, language)
  }, [language])

  const t = (key, vars = {}) => {
    const text = translations[language][key] ?? translations.en[key] ?? key
    return text.replace(/\{(\w+)\}/g, (match, name) => (name in vars ? vars[name] : match))
  }

  return (
    <LanguageContext.Provider value={{ language, setLanguage, t, locale: LOCALES[language] }}>
      {children}
    </LanguageContext.Provider>
  )
}

export function useLanguage() {
  const context = useContext(LanguageContext)
  if (!context) {
    throw new Error('useLanguage must be used within LanguageProvider')
  }
  return context
}