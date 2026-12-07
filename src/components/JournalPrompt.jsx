import { useEffect, useRef, useState } from 'react'
import { useLanguage } from '../i18n/LanguageContext'
import { callApi } from '../utils/api'

const BUCKETS = ['low', 'mid', 'high']

function bucketFor(mood) {
  if (mood === 1 || mood === 2) return 'low'
  if (mood === 4 || mood === 5) return 'high'
  return 'mid'
}

function JournalPrompt({ mood, tags, onUse }) {
  const { t, language } = useLanguage()
  const [open, setOpen] = useState(false)
  const [prompt, setPrompt] = useState(null)
  const lastKey = useRef('')
  const requestId = useRef(0)
  const abortRef = useRef(null)

  useEffect(() => () => abortRef.current?.abort(), [])

  const show = async () => {
    const bucket = bucketFor(mood)
    if (!BUCKETS.includes(bucket)) return

    let key = lastKey.current
    for (let attempt = 0; attempt < 6 && key === lastKey.current; attempt += 1) {
      key = `prompt.${bucket}.${1 + Math.floor(Math.random() * 4)}`
    }
    lastKey.current = key

    setOpen(true)
    setPrompt({ key, text: null, ai: false })

    abortRef.current?.abort()
    const controller = new AbortController()
    abortRef.current = controller
    requestId.current += 1
    const current = requestId.current

    try {
      const data = await callApi(
        '/api/prompt',
        { mood: mood ?? null, tags: (tags || []).slice(0, 6), language },
        controller.signal
      )
      if (data.source !== 'device' && requestId.current === current && typeof data.text === 'string' && data.text.trim()) {
        setPrompt({ key, text: data.text.trim(), ai: true })
      }
    } catch {
      /* The instant prompt stays; failures are intentionally silent. */
    }
  }

  const use = () => {
    if (!prompt) return
    onUse(prompt.ai ? prompt.text : t(prompt.key))
    setOpen(false)
  }

  return (
    <div className="mb-3">
      {!open && (
        <button type="button" onClick={show} className="chip">
          <span aria-hidden="true">💡</span> {t('prompt.button')}
        </button>
      )}

      {open && prompt && (
        <div className="animate-fade-up rounded-2xl bg-amber-50 p-4 dark:bg-amber-950/30">
          <p className="break-words text-sm font-medium text-amber-900 dark:text-amber-200">
            <span aria-hidden="true">💡 </span>
            {prompt.ai ? prompt.text : t(prompt.key)}
          </p>
          {!prompt.ai && <p className="text-xs">On-device prompt</p>}
          {prompt.ai && (
            <p className="mt-1 text-xs text-amber-700/80 dark:text-amber-300/70">✨ {t('prompt.ai')}</p>
          )}
          <div className="mt-3 flex flex-wrap gap-2">
            <button type="button" onClick={use} className="btn-primary">
              {t('prompt.use')}
            </button>
            <button type="button" onClick={show} className="btn-ghost">
              {t('prompt.another')}
            </button>
          </div>
        </div>
      )}
    </div>
  )
}

export default JournalPrompt