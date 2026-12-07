import { useEffect, useRef, useState } from 'react'
import { useHealthData } from '../context/HealthDataContext'
import { useLanguage } from '../i18n/LanguageContext'
import { aiErrorKeys, callApi } from '../utils/api'
import { entriesFromDraft, toDraft } from '../utils/captureDraft'
import { fireConfetti } from '../utils/confetti'
import { getTodayFormatted } from '../utils/helpers'
import { MOOD_EMOJI } from '../utils/moods'
import { useBreathing } from './BreathingContext'
import CaptureReview from './CaptureReview'
import { Icon } from './Icons'
import { useToast } from './Toast'

const PAGES = ['dashboard', 'journal', 'analytics', 'settings']
const ERRORS = { signin: 'cap.errSignin', limit: 'cap.errLimit', generic: 'cap.errGeneric' }

function CommandPalette({ onNavigate, isDark, onToggleDark, onTour }) {
  const { t, language } = useLanguage()
  const toast = useToast()
  const openBreathing = useBreathing()
  const { addMoodEntry, addSleepEntry, addWaterEntry, addExerciseEntry, addMealEntry } = useHealthData()

  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState('')
  const [active, setActive] = useState(0)
  const [stage, setStage] = useState('commands')
  const [draft, setDraft] = useState(null)
  const [errorKey, setErrorKey] = useState('')
  const inputRef = useRef(null)
  const dialogRef = useRef(null)
  const listRef = useRef(null)
  const abortRef = useRef(null)

  const reset = () => {
    abortRef.current?.abort()
    setQuery('')
    setActive(0)
    setStage('commands')
    setDraft(null)
    setErrorKey('')
  }

  const close = () => {
    setOpen(false)
    reset()
  }

  useEffect(() => {
    const onKey = (event) => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault()
        setOpen((value) => {
          if (value) reset()
          return !value
        })
      }
    }
    const onOpen = () => setOpen(true)
    window.addEventListener('keydown', onKey)
    window.addEventListener('open-palette', onOpen)
    return () => {
      window.removeEventListener('keydown', onKey)
      window.removeEventListener('open-palette', onOpen)
      abortRef.current?.abort()
    }
  }, [])

  useEffect(() => {
    if (open && stage === 'commands') inputRef.current?.focus()
  }, [open, stage])

  const stamp = () => {
    const now = new Date()
    return {
      id: Date.now(),
      timestamp: now.toISOString(),
      date: getTodayFormatted(),
      time: now.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' }),
    }
  }

  const logMood = (mood) => {
    addMoodEntry({ ...stamp(), mood, note: '', tags: [] })
    toast(t('toast.mood'))
    close()
  }

  const logWater = (ml) => {
    addWaterEntry({ ...stamp(), ml })
    toast(t('toast.water'))
    close()
  }

  const go = (id) => {
    close()
    onNavigate(id)
  }

  const startCapture = async () => {
    const text = query.trim().slice(0, 500)
    abortRef.current?.abort()
    const controller = new AbortController()
    abortRef.current = controller

    setStage('loading')
    setErrorKey('')
    try {
      const data = await callApi('/api/capture', { text, language }, controller.signal)
      const next = toDraft(data)
      const empty = !next.mood && !next.sleep && !next.water && next.exercise.length === 0 && next.meals.length === 0
      if (empty) {
        setErrorKey(data.source === 'device' ? 'On-device capture: try “I drank 500 ml of water” or “I walked for 20 minutes”.' : 'cap.nothing')
        setStage('error')
      } else {
        setDraft({ ...next, source: data.source })
        setStage('review')
      }
    } catch (err) {
      if (err.name === 'AbortError') return
      setErrorKey(aiErrorKeys[err.kind] || ERRORS[err.kind] || 'cap.errGeneric')
      setStage('error')
    }
  }

  const saveDraft = () => {
    const entries = entriesFromDraft(draft)
    entries.mood.forEach(addMoodEntry)
    entries.sleep.forEach(addSleepEntry)
    entries.water.forEach(addWaterEntry)
    entries.exercise.forEach(addExerciseEntry)
    entries.meals.forEach(addMealEntry)
    const total = Object.values(entries).reduce((sum, list) => sum + list.length, 0)
    fireConfetti({ count: 60 })
    toast(t('cap.saved', { n: total }))
    close()
  }

  // Build the list of actions.
  const q = query.trim().toLowerCase()
  const items = []

  const moodMatch = q.match(/^(?:mood|m)\s*([1-5])$/)
  const waterMatch = q.match(/^(?:water|w)\s*(\d{2,4})$/)
  if (moodMatch) {
    const mood = Number(moodMatch[1])
    items.push({
      id: 'quick-mood',
      group: 'log',
      icon: MOOD_EMOJI[mood],
      label: t('cmd.logMood', { mood: t(`mood.label.${mood}`) }),
      run: () => logMood(mood),
    })
  }
  if (waterMatch) {
    const ml = Math.min(5000, Number(waterMatch[1]))
    items.push({ id: 'quick-water', group: 'log', icon: '💧', label: t('cmd.water', { ml }), run: () => logWater(ml) })
  }

  const statics = [
    ...[5, 4, 3, 2, 1].map((mood) => ({
      id: `mood-${mood}`,
      group: 'log',
      icon: MOOD_EMOJI[mood],
      label: t('cmd.logMood', { mood: t(`mood.label.${mood}`) }),
      keywords: `mood log ${mood}`,
      run: () => logMood(mood),
    })),
    ...[250, 500].map((ml) => ({
      id: `water-${ml}`,
      group: 'log',
      icon: '💧',
      label: t('cmd.water', { ml }),
      keywords: 'water drink',
      run: () => logWater(ml),
    })),
    {
      id: 'breathe',
      group: 'log',
      icon: '🌬️',
      label: t('cmd.breathe'),
      keywords: 'breathe breathing calm relax',
      run: () => {
        close()
        openBreathing()
      },
    },
    ...PAGES.map((page) => ({
      id: `go-${page}`,
      group: 'go',
      icon: page === 'dashboard' ? '🏠' : page === 'journal' ? '📖' : page === 'analytics' ? '📊' : '⚙️',
      label: t('cmd.go', { page: t(`tab.${page}`) }),
      keywords: `go open ${page}`,
      run: () => go(page),
    })),
    {
      id: 'dark',
      group: 'app',
      icon: isDark ? '☀️' : '🌙',
      label: t('cmd.dark'),
      keywords: 'dark light theme mode',
      run: () => {
        onToggleDark()
        close()
      },
    },
    {
      id: 'tour',
      group: 'app',
      icon: '❓',
      label: t('cmd.tour'),
      keywords: 'tour help guide',
      run: () => {
        close()
        onTour()
      },
    },
  ]

  statics
    .filter((item) => !q || `${item.label} ${item.keywords}`.toLowerCase().includes(q))
    .forEach((item) => items.push(item))

  if (q.length >= 8 && !moodMatch && !waterMatch) {
    items.unshift({
      id: 'capture',
      group: 'ai',
      icon: '✨',
      label: t('cmd.capture'),
      hint: t('cmd.captureDesc', { text: query.trim().slice(0, 60) }),
      run: startCapture,
    })
  }

  const safeActive = Math.min(active, Math.max(0, items.length - 1))

  useEffect(() => {
    listRef.current?.querySelector('[data-active="true"]')?.scrollIntoView({ block: 'nearest' })
  }, [safeActive, query])

  const handleInputKey = (event) => {
    if (event.key === 'ArrowDown') {
      event.preventDefault()
      setActive((safeActive + 1) % Math.max(1, items.length))
    } else if (event.key === 'ArrowUp') {
      event.preventDefault()
      setActive((safeActive - 1 + Math.max(1, items.length)) % Math.max(1, items.length))
    } else if (event.key === 'Enter') {
      event.preventDefault()
      items[safeActive]?.run()
    }
  }

  const handleDialogKey = (event) => {
    if (event.key === 'Escape') {
      if (stage === 'commands') close()
      else {
        abortRef.current?.abort()
        setStage('commands')
        setDraft(null)
        setErrorKey('')
      }
      return
    }
    if (event.key !== 'Tab') return
    const focusable = dialogRef.current.querySelectorAll('button:not(:disabled), input, select, textarea')
    if (focusable.length === 0) return
    const first = focusable[0]
    const last = focusable[focusable.length - 1]
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault()
      last.focus()
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault()
      first.focus()
    }
  }

  return (
    <>
      {!open && (
        <button
          type="button"
          onClick={() => setOpen(true)}
          aria-label={t('cmd.open')}
          title={t('cmd.open')}
          className="fixed bottom-24 right-4 z-40 flex h-14 w-14 items-center justify-center rounded-full bg-indigo-600 text-white shadow-xl hover:bg-indigo-700 sm:bottom-8 sm:right-8"
          style={{ boxShadow: '0 12px 28px -8px rgb(var(--accent-600) / 0.7)' }}
        >
          <Icon name="plus" className="h-7 w-7" />
        </button>
      )}

      {open && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-gray-900/50 backdrop-blur-sm sm:items-start sm:p-4 sm:pt-[12vh]"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) close()
          }}
        >
          <div
            ref={dialogRef}
            role="dialog"
            aria-modal="true"
            aria-label={t('cmd.title')}
            onKeyDown={handleDialogKey}
            className="flex max-h-[85vh] w-full max-w-xl animate-pop flex-col overflow-hidden rounded-t-3xl bg-white shadow-2xl dark:bg-gray-800 sm:rounded-3xl"
            style={{ paddingBottom: 'env(safe-area-inset-bottom)' }}
          >
            {stage === 'commands' && (
              <>
                <div className="flex items-center gap-3 border-b border-black/5 px-4 dark:border-white/10">
                  <Icon name="search" className="h-5 w-5 shrink-0 text-gray-400" />
                  <input
                    ref={inputRef}
                    type="text"
                    value={query}
                    onChange={(e) => {
                      setQuery(e.target.value)
                      setActive(0)
                    }}
                    onKeyDown={handleInputKey}
                    maxLength={500}
                    placeholder={t('cmd.placeholder')}
                    aria-label={t('cmd.placeholder')}
                    className="h-14 min-w-0 flex-1 bg-transparent text-base text-gray-900 outline-none placeholder:text-gray-400 dark:text-gray-100"
                    style={{ boxShadow: 'none' }}
                  />
                  <button
                    type="button"
                    onClick={close}
                    aria-label={t('cmd.close')}
                    className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-gray-400 hover:bg-gray-100 dark:hover:bg-white/10"
                  >
                    <Icon name="x" className="h-5 w-5" />
                  </button>
                </div>

                {!q && (
                  <div className="border-b border-black/5 px-4 py-3 dark:border-white/10">
                    <p className="field-label">{t('cmd.quickMood')}</p>
                    <div className="grid grid-cols-5 gap-2">
                      {[1, 2, 3, 4, 5].map((mood) => (
                        <button
                          key={mood}
                          type="button"
                          onClick={() => logMood(mood)}
                          aria-label={t(`mood.label.${mood}`)}
                          title={t(`mood.label.${mood}`)}
                          className="flex min-h-[48px] items-center justify-center rounded-2xl bg-gray-50 text-3xl transition-transform hover:scale-105 hover:bg-indigo-50 dark:bg-white/5 dark:hover:bg-indigo-950/60"
                        >
                          <span aria-hidden="true">{MOOD_EMOJI[mood]}</span>
                        </button>
                      ))}
                    </div>
                    <p className="mt-3 text-xs text-gray-500 dark:text-gray-400">{t('cmd.example')}</p>
                  </div>
                )}

                <div ref={listRef} role="listbox" className="min-h-0 flex-1 overflow-y-auto p-2">
                  {items.length === 0 ? (
                    <p className="py-8 text-center text-sm text-gray-500 dark:text-gray-400">{t('cmd.empty')}</p>
                  ) : (
                    items.map((item, index) => (
                      <div key={item.id}>
                        {items[index - 1]?.group !== item.group && (
                          <p className="px-3 pb-1 pt-3 text-[11px] font-bold uppercase tracking-wide text-gray-400">
                            {t(`cmd.group.${item.group}`)}
                          </p>
                        )}
                        <button
                          type="button"
                          role="option"
                          aria-selected={index === safeActive}
                          data-active={index === safeActive}
                          onClick={item.run}
                          onMouseEnter={() => setActive(index)}
                          className={`flex min-h-[48px] w-full items-center gap-3 rounded-xl px-3 py-2 text-left ${
                            index === safeActive
                              ? 'bg-indigo-600 text-white'
                              : 'text-gray-800 hover:bg-gray-50 dark:text-gray-100 dark:hover:bg-white/5'
                          }`}
                        >
                          <span aria-hidden="true" className="w-7 shrink-0 text-center text-xl">{item.icon}</span>
                          <span className="min-w-0 flex-1">
                            <span className="block truncate text-sm font-semibold">{item.label}</span>
                            {item.hint && (
                              <span className={`block truncate text-xs ${index === safeActive ? 'text-white/80' : 'text-gray-500 dark:text-gray-400'}`}>
                                {item.hint}
                              </span>
                            )}
                          </span>
                          {index === safeActive && <span className="hidden text-xs font-bold text-white/80 sm:inline">↵</span>}
                        </button>
                      </div>
                    ))
                  )}
                </div>

                <p className="hidden border-t border-black/5 px-4 py-2 text-[11px] text-gray-400 dark:border-white/10 sm:block">
                  {t('cmd.hint')}
                </p>
              </>
            )}

            {stage === 'loading' && (
              <div className="flex flex-col items-center gap-4 px-6 py-14">
                <span className="text-4xl motion-safe:animate-pulse" aria-hidden="true">✨</span>
                <p aria-live="polite" className="text-sm font-semibold text-gray-700 dark:text-gray-200">{t('cap.loading')}</p>
              </div>
            )}

            {stage === 'error' && (
              <div className="space-y-4 p-6">
                <p role="alert" className="rounded-2xl bg-amber-50 px-4 py-3 text-sm text-amber-900 dark:bg-amber-950/30 dark:text-amber-200">
                  {t(errorKey)}
                </p>
                <div className="flex flex-wrap gap-2">
                  <button type="button" onClick={() => setStage('commands')} className="btn-primary">
                    {t('cap.back')}
                  </button>
                </div>
              </div>
            )}

            {stage === 'review' && draft && (
              <div className="overflow-y-auto">
                {draft.source === 'device' && <p className="p-3 text-sm">On-device capture · Check the recognized entries before saving.</p>}
                <CaptureReview
                  draft={draft}
                  setDraft={setDraft}
                  onSave={saveDraft}
                  onBack={() => {
                    setStage('commands')
                    setDraft(null)
                  }}
                />
              </div>
            )}
          </div>
        </div>
      )}
    </>
  )
}

export default CommandPalette