import { useEffect, useRef, useState } from 'react'
import { useHealthData } from '../context/HealthDataContext'
import { useLanguage } from '../i18n/LanguageContext'
import { getTodayFormatted } from '../utils/helpers'
import { MOOD_EMOJI } from '../utils/moods'
import { useToast } from './Toast'
import { useBreathing } from './BreathingContext'
import { Icon } from './Icons'

const TABS = [
  { id: 'dashboard', icon: 'dashboard' },
  { id: 'journal', icon: 'journal' },
  { id: 'analytics', icon: 'analytics' },
  { id: 'settings', icon: 'settings' },
]

function QuickLog({ onNavigate }) {
  const { t } = useLanguage()
  const toast = useToast()
  const openBreathing = useBreathing()
  const { addMoodEntry, addWaterEntry } = useHealthData()
  const [open, setOpen] = useState(false)
  const dialogRef = useRef(null)

  useEffect(() => {
    const onKey = (event) => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault()
        setOpen((value) => !value)
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  useEffect(() => {
    if (open) dialogRef.current?.querySelector('button')?.focus()
  }, [open])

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
    setOpen(false)
  }

  const logWater = (ml) => {
    addWaterEntry({ ...stamp(), ml })
    toast(t('toast.water'))
    setOpen(false)
  }

  const go = (id) => {
    onNavigate(id)
    setOpen(false)
  }

  const breathe = () => {
    setOpen(false)
    openBreathing()
  }

  const handleKeyDown = (event) => {
    if (event.key === 'Escape') {
      setOpen(false)
      return
    }
    if (event.key !== 'Tab') return
    const buttons = dialogRef.current.querySelectorAll('button')
    const first = buttons[0]
    const last = buttons[buttons.length - 1]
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
          aria-label={t('quick.open')}
          title={t('quick.open')}
          className="fixed bottom-24 right-4 z-40 flex h-14 w-14 items-center justify-center rounded-full bg-indigo-600 text-white shadow-xl hover:bg-indigo-700 sm:bottom-8 sm:right-8"
          style={{ boxShadow: '0 12px 28px -8px rgb(var(--accent-600) / 0.7)' }}
        >
          <Icon name="plus" className="h-7 w-7" />
        </button>
      )}

      {open && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-gray-900/50 backdrop-blur-sm sm:items-center sm:p-4"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) setOpen(false)
          }}
        >
          <div
            ref={dialogRef}
            role="dialog"
            aria-modal="true"
            aria-label={t('quick.title')}
            onKeyDown={handleKeyDown}
            className="w-full max-w-md animate-pop rounded-t-3xl bg-white p-5 shadow-2xl dark:bg-gray-800 sm:rounded-3xl"
            style={{ paddingBottom: 'max(1.25rem, env(safe-area-inset-bottom))' }}
          >
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-lg font-extrabold text-gray-900 dark:text-white">⚡ {t('quick.title')}</h2>
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label={t('quick.close')}
                className="flex h-11 w-11 items-center justify-center rounded-xl text-gray-500 hover:bg-gray-100 dark:text-gray-300 dark:hover:bg-gray-700"
              >
                <Icon name="x" className="h-5 w-5" />
              </button>
            </div>

            <p className="field-label">{t('quick.mood')}</p>
            <div className="mb-5 grid grid-cols-5 gap-2">
              {[1, 2, 3, 4, 5].map((mood) => (
                <button
                  key={mood}
                  type="button"
                  onClick={() => logMood(mood)}
                  aria-label={t(`mood.label.${mood}`)}
                  title={t(`mood.label.${mood}`)}
                  className="flex min-h-[56px] items-center justify-center rounded-2xl bg-gray-50 text-3xl hover:scale-105 hover:bg-indigo-50 dark:bg-white/5 dark:hover:bg-indigo-950/60"
                >
                  <span aria-hidden="true">{MOOD_EMOJI[mood]}</span>
                </button>
              ))}
            </div>

            <p className="field-label">{t('quick.water')}</p>
            <div className="mb-3 grid grid-cols-2 gap-2">
              <button type="button" onClick={() => logWater(250)} className="chip">
                💧 {t('water.add250')}
              </button>
              <button type="button" onClick={() => logWater(500)} className="chip">
                💧💧 {t('water.add500')}
              </button>
            </div>

            <button type="button" onClick={breathe} className="chip mb-5 w-full">
              🌬️ {t('breathe.quick')}
            </button>

            <p className="field-label">{t('quick.goto')}</p>
            <div className="grid grid-cols-2 gap-2">
              {TABS.map((tab) => (
                <button key={tab.id} type="button" onClick={() => go(tab.id)} className="btn-ghost justify-start">
                  <Icon name={tab.icon} className="h-4 w-4" />
                  {t(`tab.${tab.id}`)}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}
    </>
  )
}

export default QuickLog