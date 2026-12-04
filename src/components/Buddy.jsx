import { useEffect, useRef, useState } from 'react'
import { useLanguage } from '../i18n/LanguageContext'
import { useA11y } from '../utils/a11y'
import { haptic } from '../utils/haptics'

const BODY = 'rgb(var(--accent-100))'
const DARK = 'rgb(var(--accent-900))'

function Buddy({ mood, level, lines, size = 104 }) {
  const { t } = useLanguage()
  const { reduceMotion } = useA11y()
  const [bubble, setBubble] = useState(null)
  const [jump, setJump] = useState(false)
  const lastLine = useRef(-1)
  const bubbleTimer = useRef(null)
  const jumpTimer = useRef(null)

  const still = reduceMotion || Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches)
  const rounded = mood === null ? null : Math.min(5, Math.max(1, Math.round(mood)))

  useEffect(
    () => () => {
      clearTimeout(bubbleTimer.current)
      clearTimeout(jumpTimer.current)
    },
    []
  )

  const tap = () => {
    haptic('soft')

    let index = Math.floor(Math.random() * lines.length)
    if (lines.length > 1 && index === lastLine.current) index = (index + 1) % lines.length
    lastLine.current = index
    setBubble(lines[index])
    setJump(true)

    clearTimeout(bubbleTimer.current)
    clearTimeout(jumpTimer.current)
    bubbleTimer.current = setTimeout(() => setBubble(null), 3600)
    jumpTimer.current = setTimeout(() => setJump(false), 900)
  }

  const blink = still ? null : (
    <animate attributeName="ry" values="7;7;1;7;7" keyTimes="0;0.9;0.94;0.98;1" dur="4.6s" repeatCount="indefinite" />
  )

  return (
    <div className="relative">
      {bubble && (
        <div
          role="status"
          className="absolute right-full top-2 z-20 mr-3 w-40 animate-pop rounded-2xl bg-white px-3 py-2 text-xs font-semibold text-gray-800 shadow-xl"
        >
          {bubble}
          <span className="absolute -right-1 top-4 h-2.5 w-2.5 rotate-45 bg-white" />
        </div>
      )}

      <button
        type="button"
        onClick={tap}
        aria-label={t('buddy.tap')}
        title={t('buddy.tap')}
        className={`block rounded-full ${jump && !still ? 'animate-bounce' : still ? '' : 'animate-float'}`}
        style={{ width: size, height: size }}
      >
        <svg viewBox="0 0 120 120" width={size} height={size} aria-hidden="true">
          <ellipse cx="44" cy="109" rx="11" ry="5" style={{ fill: 'rgb(var(--accent-200))' }} />
          <ellipse cx="76" cy="109" rx="11" ry="5" style={{ fill: 'rgb(var(--accent-200))' }} />
          <circle cx="15" cy="72" r="8" style={{ fill: BODY }} />
          <circle cx="105" cy="72" r="8" style={{ fill: BODY }} />
          <ellipse cx="60" cy="66" rx="44" ry="42" style={{ fill: BODY }} />
          <ellipse cx="46" cy="44" rx="16" ry="9" fill="#ffffff" opacity="0.45" transform="rotate(-25 46 44)" />

          {level < 5 && (
            <>
              <path d="M60 25 L60 17" stroke="#16a34a" strokeWidth="2.5" strokeLinecap="round" />
              <path d="M60 19 C58 8 67 3 77 5 C75 15 69 19 60 19 Z" fill="#4ade80" />
            </>
          )}
          {level >= 5 && level < 8 && (
            <>
              <path d="M60 1 L43 31 L77 31 Z" fill="#f472b6" />
              <path d="M52 15 L68 15 L71 21 L49 21 Z" fill="#fbcfe8" opacity="0.85" />
              <circle cx="60" cy="3" r="4" fill="#fde68a" />
            </>
          )}
          {level >= 8 && (
            <>
              <path
                d="M42 33 L44 13 L53 24 L60 9 L67 24 L76 13 L78 33 Z"
                fill="#fbbf24"
                stroke="#f59e0b"
                strokeWidth="2"
                strokeLinejoin="round"
              />
              <circle cx="60" cy="27" r="2.6" fill="#ef4444" />
              <circle cx="49" cy="28" r="2" fill="#38bdf8" />
              <circle cx="71" cy="28" r="2" fill="#38bdf8" />
            </>
          )}

          {rounded === 5 ? (
            <>
              <path d="M39 63 Q46 52 53 63" fill="none" stroke={DARK} strokeWidth="3.5" strokeLinecap="round" />
              <path d="M67 63 Q74 52 81 63" fill="none" stroke={DARK} strokeWidth="3.5" strokeLinecap="round" />
            </>
          ) : (
            <>
              <ellipse cx="46" cy="60" rx="6" ry="7" fill={DARK}>
                {blink}
              </ellipse>
              <ellipse cx="74" cy="60" rx="6" ry="7" fill={DARK}>
                {blink}
              </ellipse>
              <circle cx="48" cy="57" r="2" fill="#ffffff" />
              <circle cx="76" cy="57" r="2" fill="#ffffff" />
            </>
          )}

          {(rounded === 1 || rounded === 2) && (
            <>
              <path d="M38 50 L53 54" stroke={DARK} strokeWidth="3" strokeLinecap="round" />
              <path d="M82 50 L67 54" stroke={DARK} strokeWidth="3" strokeLinecap="round" />
            </>
          )}
          {rounded === 1 && <path d="M40 68 Q36 75 40 79 Q44 75 40 68 Z" fill="#7dd3fc" />}

          <ellipse cx="34" cy="76" rx="7" ry="4.5" fill="#fb7185" opacity="0.45" />
          <ellipse cx="86" cy="76" rx="7" ry="4.5" fill="#fb7185" opacity="0.45" />

          {rounded === 1 && <path d="M48 87 Q60 77 72 87" fill="none" stroke={DARK} strokeWidth="3.5" strokeLinecap="round" />}
          {rounded === 2 && <path d="M50 85 Q60 80 70 85" fill="none" stroke={DARK} strokeWidth="3.5" strokeLinecap="round" />}
          {rounded === 3 && <path d="M51 83 L69 83" fill="none" stroke={DARK} strokeWidth="3.5" strokeLinecap="round" />}
          {rounded === 4 && <path d="M47 80 Q60 92 73 80" fill="none" stroke={DARK} strokeWidth="3.5" strokeLinecap="round" />}
          {rounded === 5 && (
            <>
              <path d="M45 78 Q60 100 75 78 Z" fill={DARK} />
              <ellipse cx="60" cy="90" rx="7" ry="4" fill="#fb7185" />
            </>
          )}
          {rounded === null && (
            <path d="M52 82 Q60 87 68 82" fill="none" stroke={DARK} strokeWidth="3.5" strokeLinecap="round" />
          )}

          {rounded === 5 && (
            <>
              <path d="M102 26 l2.2 6.3 6.3 2.2 -6.3 2.2 -2.2 6.3 -2.2 -6.3 -6.3 -2.2 6.3 -2.2z" fill="#fde68a">
                {!still && <animate attributeName="opacity" values="0.2;1;0.2" dur="1.8s" repeatCount="indefinite" />}
              </path>
              <path d="M16 34 l1.8 5 5 1.8 -5 1.8 -1.8 5 -1.8 -5 -5 -1.8 5 -1.8z" fill="#fde68a">
                {!still && <animate attributeName="opacity" values="1;0.2;1" dur="2.2s" repeatCount="indefinite" />}
              </path>
            </>
          )}

          {level >= 3 && (
            <>
              <path d="M60 101 L47 94 L47 108 Z" style={{ fill: 'rgb(var(--accent-600))' }} />
              <path d="M60 101 L73 94 L73 108 Z" style={{ fill: 'rgb(var(--accent-600))' }} />
              <circle cx="60" cy="101" r="3.6" style={{ fill: 'rgb(var(--accent-800))' }} />
            </>
          )}
        </svg>
      </button>
    </div>
  )
}

export default Buddy