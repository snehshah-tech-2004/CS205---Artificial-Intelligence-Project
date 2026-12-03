import { useEffect, useMemo, useRef, useState } from 'react'
import { useLanguage } from '../i18n/LanguageContext'
import { Icon } from './Icons'

const TECHNIQUES = [
  { id: 'calm', phases: [['inhale', 4], ['exhale', 6]] },
  { id: 'box', phases: [['inhale', 4], ['hold', 4], ['exhale', 4], ['hold', 4]] },
  { id: '478', phases: [['inhale', 4], ['hold', 7], ['exhale', 8]] },
]

const SMALL = 0.55

function BreathingExercise({ onClose }) {
  const { t } = useLanguage()
  const [techniqueId, setTechniqueId] = useState('calm')
  const [running, setRunning] = useState(false)
  const [phaseIndex, setPhaseIndex] = useState(0)
  const [secondsLeft, setSecondsLeft] = useState(0)
  const [cycles, setCycles] = useState(0)
  const dialogRef = useRef(null)
  const reduceMotion = useMemo(
    () => Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches),
    []
  )

  const technique = TECHNIQUES.find((item) => item.id === techniqueId)
  const phases = technique.phases
  const [kind, duration] = phases[phaseIndex]

  useEffect(() => {
    dialogRef.current?.querySelector('[data-primary]')?.focus()
  }, [])

  useEffect(() => {
    if (!running) return undefined

    const [, dur] = phases[phaseIndex]
    setSecondsLeft(dur)

    const ticker = setInterval(() => setSecondsLeft((seconds) => seconds - 1), 1000)
    const advance = setTimeout(() => {
      const next = phaseIndex + 1
      if (next >= phases.length) {
        setCycles((count) => count + 1)
        setPhaseIndex(0)
      } else {
        setPhaseIndex(next)
      }
    }, dur * 1000)

    return () => {
      clearInterval(ticker)
      clearTimeout(advance)
    }
  }, [running, phaseIndex, cycles, techniqueId])

  const start = () => {
    setCycles(0)
    setPhaseIndex(0)
    setRunning(true)
  }

  const stop = () => {
    setRunning(false)
    setPhaseIndex(0)
  }

  const resolveKind = () => {
    for (let i = 0; i < phases.length; i += 1) {
      const candidate = phases[(phaseIndex - i + phases.length) % phases.length][0]
      if (candidate !== 'hold') return candidate
    }
    return 'inhale'
  }

  const effectiveKind = kind === 'hold' ? resolveKind() : kind
  const expanded = running && effectiveKind === 'inhale'
  const scale = expanded ? 1 : SMALL
  const transitionSeconds = !running ? 0.6 : kind === 'hold' ? 0 : duration

  const handleKeyDown = (event) => {
    if (event.key === 'Escape') {
      onClose()
      return
    }
    if (event.key !== 'Tab') return
    const buttons = dialogRef.current.querySelectorAll('button:not(:disabled)')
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
    <div
      ref={dialogRef}
      role="dialog"
      aria-modal="true"
      aria-label={t('breathe.title')}
      onKeyDown={handleKeyDown}
      className="fixed inset-0 z-[60] flex animate-pop flex-col overflow-y-auto bg-gradient-to-br from-indigo-600 via-indigo-700 to-indigo-900 text-white"
      style={{ paddingTop: 'env(safe-area-inset-top)', paddingBottom: 'env(safe-area-inset-bottom)' }}
    >
      <div className="flex items-center justify-between px-5 py-4">
        <h2 className="text-lg font-extrabold">🌬️ {t('breathe.title')}</h2>
        <button
          type="button"
          onClick={onClose}
          aria-label={t('breathe.close')}
          className="flex h-11 w-11 items-center justify-center rounded-xl bg-white/15 hover:bg-white/25"
        >
          <Icon name="x" className="h-5 w-5" />
        </button>
      </div>

      <div className="flex flex-1 flex-col items-center justify-center gap-8 px-5 pb-8">
        <div className="relative flex h-72 w-72 items-center justify-center sm:h-80 sm:w-80">
          <div className="absolute inset-0 rounded-full border border-white/20" />
          <div
            className="absolute inset-0 rounded-full bg-white/25 ring-1 ring-white/40 backdrop-blur"
            style={{
              transform: `scale(${reduceMotion ? 1 : scale})`,
              opacity: reduceMotion ? (expanded ? 1 : 0.6) : 1,
              boxShadow: '0 0 90px rgba(255,255,255,0.35)',
              transitionProperty: 'transform, opacity',
              transitionDuration: reduceMotion ? '0s' : `${transitionSeconds}s`,
              transitionTimingFunction: 'ease-in-out',
            }}
          />
          <div className="relative text-center" aria-live="polite">
            {running ? (
              <>
                <p className="text-2xl font-extrabold">{t(`breathe.${kind}`)}</p>
                <p className="mt-1 text-5xl font-extrabold tabular-nums">{Math.max(1, secondsLeft)}</p>
              </>
            ) : (
              <p className="max-w-[12rem] text-base font-medium text-white/90">
                {cycles > 0 ? t('breathe.done') : t('breathe.ready')}
              </p>
            )}
          </div>
        </div>

        <p className="text-sm font-semibold text-white/80">{t('breathe.rounds', { n: cycles })}</p>

        <div className="w-full max-w-md">
          <p className="mb-2 text-center text-xs font-semibold uppercase tracking-wide text-white/70">
            {t('breathe.technique')}
          </p>
          <div className="grid grid-cols-3 gap-2">
            {TECHNIQUES.map((item) => (
              <button
                key={item.id}
                type="button"
                disabled={running}
                onClick={() => setTechniqueId(item.id)}
                aria-pressed={techniqueId === item.id}
                className={`min-h-[64px] rounded-2xl border px-2 py-2 text-center transition-colors disabled:cursor-not-allowed ${
                  techniqueId === item.id
                    ? 'border-white bg-white text-indigo-800'
                    : 'border-white/25 bg-white/10 text-white hover:bg-white/20 disabled:opacity-50'
                }`}
              >
                <span className="block text-sm font-extrabold">{t(`breathe.tech.${item.id}.name`)}</span>
                <span className="block text-[10px] leading-tight opacity-80">{t(`breathe.tech.${item.id}.desc`)}</span>
              </button>
            ))}
          </div>
        </div>

        <button
          type="button"
          data-primary
          onClick={running ? stop : start}
          className="inline-flex min-h-[52px] min-w-[12rem] items-center justify-center rounded-2xl bg-white px-8 text-base font-extrabold text-indigo-800 shadow-xl hover:bg-indigo-50"
        >
          {running ? t('breathe.stop') : t('breathe.begin')}
        </button>

        <p className="text-xs text-white/60">{t('breathe.disclaimer')}</p>
      </div>
    </div>
  )
}

export default BreathingExercise
