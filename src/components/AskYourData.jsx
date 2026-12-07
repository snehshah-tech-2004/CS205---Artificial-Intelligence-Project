import { useEffect, useMemo, useRef, useState } from 'react'
import { useHealthData } from '../context/HealthDataContext'
import { useLanguage } from '../i18n/LanguageContext'
import { buildSummary } from '../utils/healthSummary'
import { aiErrorKeys, callApi } from '../utils/api'
import { CardHeader, EmptyState } from './Ui'

const MAX_LEN = 500
const CHIPS = [1, 2, 3, 4]
const ERRORS = { signin: 'ask.errSignin', limit: 'ask.errLimit', generic: 'ask.errGeneric' }

function AskYourData() {
  const { t, language } = useLanguage()
  const health = useHealthData()
  const [messages, setMessages] = useState([])
  const [input, setInput] = useState('')
  const [loading, setLoading] = useState(false)
  const [errorKey, setErrorKey] = useState('')
  const listRef = useRef(null)
  const abortRef = useRef(null)

  const { moodEntries, sleepEntries, waterEntries, exerciseEntries, mealEntries, waterGoal } = health
  const hasData = useMemo(
    () => buildSummary(health) !== null,
    [moodEntries, sleepEntries, waterEntries, exerciseEntries, mealEntries, waterGoal]
  )

  useEffect(() => () => abortRef.current?.abort(), [])

  useEffect(() => {
    const list = listRef.current
    if (list) list.scrollTop = list.scrollHeight
  }, [messages, loading, errorKey])

  const request = async (history) => {
    const summary = buildSummary(health)
    if (!summary) {
      setErrorKey('ask.empty')
      return
    }

    abortRef.current?.abort()
    const controller = new AbortController()
    abortRef.current = controller

    setLoading(true)
    setErrorKey('')
    try {
      const data = await callApi(
        '/api/chat',
        { summary, messages: history.slice(-8), language },
        controller.signal
      )
      setMessages([...history, { role: 'assistant', text: data.text }])
    } catch (err) {
      if (err.name === 'AbortError') return
      setErrorKey(aiErrorKeys[err.kind] || ERRORS[err.kind] || 'ask.errGeneric')
    } finally {
      if (abortRef.current === controller) setLoading(false)
    }
  }

  const send = (raw) => {
    const text = raw.trim()
    if (!text || loading) return
    const history = [...messages, { role: 'user', text }]
    setMessages(history)
    setInput('')
    request(history)
  }

  const retry = () => {
    if (loading || messages.length === 0) return
    request(messages)
  }

  const clear = () => {
    abortRef.current?.abort()
    setMessages([])
    setInput('')
    setErrorKey('')
    setLoading(false)
  }

  const handleKeyDown = (event) => {
    if (event.key === 'Enter' && !event.shiftKey) {
      event.preventDefault()
      send(input)
    }
  }

  const lastIsUser = messages.length > 0 && messages[messages.length - 1].role === 'user'

  if (!hasData && messages.length === 0) {
    return (
      <div className="card">
        <CardHeader emoji="💬" title={t('ask.title')} subtitle={t('ask.subtitle')} />
        <EmptyState emoji="🫥" text={t('ask.empty')} />
      </div>
    )
  }

  return (
    <div className="card">
      <CardHeader emoji="💬" title={t('ask.title')} subtitle={t('ask.subtitle')} />

      {messages.length === 0 && (
        <div className="mb-4 flex flex-wrap gap-2">
          {CHIPS.map((n) => (
            <button key={n} type="button" onClick={() => send(t(`ask.chip.${n}`))} className="chip text-left">
              {t(`ask.chip.${n}`)}
            </button>
          ))}
        </div>
      )}

      {(messages.length > 0 || loading || errorKey) && (
        <div ref={listRef} role="log" aria-live="polite" className="mb-4 max-h-96 space-y-3 overflow-y-auto pr-1">
          {messages.map((message, index) => (
            <div key={index} className={`flex ${message.role === 'user' ? 'justify-end' : 'justify-start'}`}>
              <p
                className={`max-w-[85%] whitespace-pre-wrap break-words rounded-2xl px-4 py-2.5 text-sm ${
                  message.role === 'user'
                    ? 'rounded-br-md bg-indigo-600 text-white'
                    : 'rounded-bl-md bg-gray-100 text-gray-900 dark:bg-white/10 dark:text-gray-100'
                }`}
              >
                {message.text}
              </p>
            </div>
          ))}

          {loading && (
            <div className="flex justify-start">
              <div className="flex items-center gap-1.5 rounded-2xl rounded-bl-md bg-gray-100 px-4 py-3 dark:bg-white/10">
                {[0, 1, 2].map((i) => (
                  <span
                    key={i}
                    className="h-2 w-2 animate-pulse rounded-full bg-gray-400 dark:bg-gray-300"
                    style={{ animationDelay: `${i * 0.2}s` }}
                  />
                ))}
                <span className="sr-only">{t('ask.typing')}</span>
              </div>
            </div>
          )}

          {errorKey && (
            <div className="flex justify-start">
              <div className="max-w-[85%] rounded-2xl rounded-bl-md bg-amber-50 px-4 py-2.5 text-sm text-amber-900 dark:bg-amber-950/30 dark:text-amber-200">
                <p role="alert" className="break-words">{t(errorKey)}</p>
                {lastIsUser && (
                  <button type="button" onClick={retry} className="mt-1 min-h-[44px] font-semibold underline">
                    {t('ask.retry')}
                  </button>
                )}
              </div>
            </div>
          )}
        </div>
      )}

      <label htmlFor="ask-input" className="sr-only">
        {t('ask.inputLabel')}
      </label>
      <textarea
        id="ask-input"
        value={input}
        onChange={(e) => setInput(e.target.value)}
        onKeyDown={handleKeyDown}
        maxLength={MAX_LEN}
        rows={2}
        placeholder={t('ask.placeholder')}
        className="field"
      />
      <div className="mt-2 flex items-center justify-between gap-3">
        <span className="text-xs text-gray-400">
          {input.length} / {MAX_LEN}
        </span>
        <div className="flex gap-2">
          {messages.length > 0 && (
            <button type="button" onClick={clear} className="btn-ghost">
              {t('ask.clear')}
            </button>
          )}
          <button
            type="button"
            onClick={() => send(input)}
            disabled={loading || !input.trim()}
            className="btn-primary"
          >
            {t('ask.send')}
          </button>
        </div>
      </div>

      <p className="mt-4 text-xs text-gray-500 dark:text-gray-400">{t('ask.privacy')}</p>
      <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">{t('ask.disclaimer')}</p>
    </div>
  )
}

export default AskYourData