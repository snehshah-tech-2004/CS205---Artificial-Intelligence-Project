import { useState } from 'react'
import {
  createUserWithEmailAndPassword,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
} from 'firebase/auth'
import { auth, googleProvider } from '../firebase'
import { useLanguage } from '../i18n/LanguageContext'
import LanguagePicker from './LanguagePicker'

const KNOWN_ERRORS = [
  'auth/invalid-credential',
  'auth/invalid-email',
  'auth/email-already-in-use',
  'auth/weak-password',
  'auth/too-many-requests',
  'auth/network-request-failed',
  'auth/popup-blocked',
]

const IGNORED_CODES = ['auth/popup-closed-by-user', 'auth/cancelled-popup-request']

const FEATURES = [
  { emoji: '📝', key: 'login.f1' },
  { emoji: '📈', key: 'login.f2' },
  { emoji: '🔒', key: 'login.f3' },
]

function LoginScreen() {
  const { t } = useLanguage()
  const [mode, setMode] = useState('signin')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')
  const [busy, setBusy] = useState(false)

  const switchMode = (next) => {
    setMode(next)
    setError('')
    setMessage('')
  }

  const run = async (action) => {
    setBusy(true)
    setError('')
    setMessage('')
    try {
      await action()
    } catch (err) {
      if (!IGNORED_CODES.includes(err.code)) {
        setError(KNOWN_ERRORS.includes(err.code) ? `login.err.${err.code}` : 'login.err.generic')
      }
    } finally {
      setBusy(false)
    }
  }

  const handleSubmit = (e) => {
    e.preventDefault()
    const trimmed = email.trim()

    if (mode === 'reset') {
      run(async () => {
        await sendPasswordResetEmail(auth, trimmed)
        setMessage('login.resetSent')
      })
      return
    }

    if (mode === 'signup' && password.length < 8) {
      setError('login.err.auth/weak-password')
      return
    }

    run(() =>
      mode === 'signup'
        ? createUserWithEmailAndPassword(auth, trimmed, password)
        : signInWithEmailAndPassword(auth, trimmed, password)
    )
  }

  const linkClass =
    'min-h-[44px] text-left font-semibold text-indigo-600 hover:underline dark:text-indigo-300'

  return (
    <div className="flex min-h-screen items-center justify-center p-4">
      <div className="grid w-full max-w-4xl grid-cols-1 animate-fade-up overflow-hidden rounded-3xl border border-black/5 bg-white shadow-2xl dark:border-white/10 dark:bg-gray-800 md:grid-cols-2">
        <div className="relative hidden flex-col justify-between overflow-hidden bg-gradient-to-br from-indigo-500 via-indigo-600 to-indigo-800 p-10 text-white md:flex">
          <div className="pointer-events-none absolute -right-16 -top-16 h-64 w-64 rounded-full bg-white/10 blur-2xl" />
          <div className="pointer-events-none absolute -bottom-24 -left-10 h-64 w-64 rounded-full bg-white/10 blur-3xl" />

          <div className="relative">
            <div className="mb-6 flex h-14 w-14 items-center justify-center rounded-2xl bg-white/20 text-3xl backdrop-blur">
              🙂
            </div>
            <h1 className="text-3xl font-extrabold tracking-tight">{t('app.title')}</h1>
            <p className="mt-3 text-lg text-white/85">{t('login.tagline')}</p>
          </div>

          <ul className="relative mt-10 space-y-4">
            {FEATURES.map((feature) => (
              <li key={feature.key} className="flex items-center gap-3 text-sm font-medium text-white/90">
                <span aria-hidden="true" className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white/15 text-xl">
                  {feature.emoji}
                </span>
                {t(feature.key)}
              </li>
            ))}
          </ul>
        </div>

        <div className="p-6 sm:p-10">
          <div className="mb-6 flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 md:invisible">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-400 to-indigo-600 text-xl">
                🙂
              </div>
              <p className="text-base font-extrabold text-gray-900 dark:text-white">{t('app.title')}</p>
            </div>
            <LanguagePicker />
          </div>

          <h2 className="mb-6 text-2xl font-extrabold text-gray-900 dark:text-white">{t(`login.${mode}`)}</h2>

          <form onSubmit={handleSubmit} className="space-y-4">
            <label className="block">
              <span className="field-label">{t('login.email')}</span>
              <input
                type="email"
                required
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="field"
              />
            </label>

            {mode !== 'reset' && (
              <label className="block">
                <span className="field-label">{t('login.password')}</span>
                <input
                  type="password"
                  required
                  autoComplete={mode === 'signup' ? 'new-password' : 'current-password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="field"
                />
                {mode === 'signup' && (
                  <span className="mt-1 block text-xs text-gray-500 dark:text-gray-400">{t('login.passwordHint')}</span>
                )}
              </label>
            )}

            {error && (
              <p role="alert" className="rounded-xl bg-amber-50 px-3 py-2 text-sm text-amber-800 dark:bg-amber-950/30 dark:text-amber-200">
                {t(error)}
              </p>
            )}
            {message && (
              <p aria-live="polite" className="rounded-xl bg-emerald-50 px-3 py-2 text-sm text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300">
                {t(message)}
              </p>
            )}

            <button type="submit" disabled={busy} className="btn-primary w-full">
              {busy ? t('login.wait') : t(`login.btn.${mode}`)}
            </button>
          </form>

          {mode !== 'reset' && (
            <>
              <div className="my-5 flex items-center gap-3 text-xs text-gray-400">
                <div className="h-px flex-1 bg-black/10 dark:bg-white/10" />
                <span>•</span>
                <div className="h-px flex-1 bg-black/10 dark:bg-white/10" />
              </div>
              <button
                type="button"
                disabled={busy}
                onClick={() => run(() => signInWithPopup(auth, googleProvider))}
                className="btn-ghost w-full"
              >
                <svg viewBox="0 0 48 48" className="h-5 w-5" aria-hidden="true">
                  <path fill="#EA4335" d="M24 9.5c3.5 0 6.6 1.2 9.1 3.6l6.8-6.8C35.8 2.4 30.3 0 24 0 14.6 0 6.5 5.4 2.6 13.2l7.9 6.1C12.4 13.6 17.7 9.5 24 9.5z" />
                  <path fill="#4285F4" d="M46.1 24.5c0-1.6-.1-3.1-.4-4.5H24v9h12.4c-.5 2.9-2.2 5.3-4.6 6.9l7.4 5.7c4.3-4 6.9-9.9 6.9-17.1z" />
                  <path fill="#FBBC05" d="M10.5 28.7c-.5-1.4-.8-2.9-.8-4.7s.3-3.2.8-4.7l-7.9-6.1C.9 16.4 0 20.100 0 24s.9 7.600 2.600 10.800l7.900-6.100z" />
                  <path fill="#34A853" d="M24 48c6.5 0 11.900-2.100 15.900-5.800l-7.400-5.700c-2.100 1.400-4.800 2.300-8.500 2.300-6.300 0-11.600-4.100-13.500-9.800l-7.900 6.100C6.500 42.600 14.600 48 24 48z" />
                </svg>
                {t('login.google')}
              </button>
            </>
          )}

          <div className="mt-5 flex flex-col gap-1 text-sm">
            {mode === 'signin' && (
              <>
                <button type="button" onClick={() => switchMode('reset')} className={linkClass}>
                  {t('login.forgot')}
                </button>
                <button type="button" onClick={() => switchMode('signup')} className={linkClass}>
                  {t('login.new')}
                </button>
              </>
            )}
            {mode !== 'signin' && (
              <button type="button" onClick={() => switchMode('signin')} className={linkClass}>
                {t('login.back')}
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}

export default LoginScreen