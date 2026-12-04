import { useEffect, useRef, useState } from 'react'
import { useLanguage } from '../i18n/LanguageContext'
import { Icon } from './Icons'

const Recognition =
  typeof window !== 'undefined' ? window.SpeechRecognition || window.webkitSpeechRecognition : undefined

function VoiceButton({ onText }) {
  const { t, locale } = useLanguage()
  const [listening, setListening] = useState(false)
  const [errorKey, setErrorKey] = useState('')
  const recognitionRef = useRef(null)

  useEffect(() => () => recognitionRef.current?.abort?.(), [])

  if (!Recognition) return null

  const start = () => {
    const recognition = new Recognition()
    recognition.lang = locale
    recognition.continuous = true
    recognition.interimResults = false

    recognition.onresult = (event) => {
      let text = ''
      for (let i = event.resultIndex; i < event.results.length; i += 1) {
        if (event.results[i].isFinal) text += event.results[i][0].transcript
      }
      if (text.trim()) onText(text.trim())
    }
    recognition.onerror = (event) => {
      if (event.error === 'not-allowed' || event.error === 'service-not-allowed') setErrorKey('voice.errPermission')
      else if (event.error !== 'no-speech' && event.error !== 'aborted') setErrorKey('voice.errGeneric')
      setListening(false)
    }
    recognition.onend = () => setListening(false)

    recognitionRef.current = recognition
    setErrorKey('')
    try {
      recognition.start()
      setListening(true)
    } catch {
      setListening(false)
    }
  }

  const stop = () => recognitionRef.current?.stop()

  return (
    <div className="mb-3">
      <button
        type="button"
        onClick={listening ? stop : start}
        aria-pressed={listening}
        className={`inline-flex min-h-[44px] items-center gap-2 rounded-xl border px-4 text-sm font-semibold ${
          listening
            ? 'border-rose-500 bg-rose-50 text-rose-700 dark:bg-rose-950/40 dark:text-rose-300'
            : 'border-gray-200 bg-white text-gray-700 hover:bg-gray-50 dark:border-white/10 dark:bg-gray-800 dark:text-gray-200'
        }`}
      >
        {listening ? (
          <span className="relative flex h-3 w-3">
            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-rose-500 opacity-75" />
            <span className="relative inline-flex h-3 w-3 rounded-full bg-rose-500" />
          </span>
        ) : (
          <Icon name="mic" className="h-4 w-4" />
        )}
        {listening ? t('voice.stop') : t('voice.start')}
      </button>

      {listening && (
        <p aria-live="polite" className="mt-2 text-sm font-medium text-rose-700 dark:text-rose-300">
          {t('voice.listening')}
        </p>
      )}
      {errorKey && (
        <p role="alert" className="mt-2 text-sm text-amber-700 dark:text-amber-300">
          {t(errorKey)}
        </p>
      )}
      <p className="mt-1 text-xs text-gray-400">{t('voice.note')}</p>
    </div>
  )
}

export default VoiceButton