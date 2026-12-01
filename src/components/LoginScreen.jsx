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

const inputClass =
  'w-full min-h-[44px] px-3 py-2 rounded-lg border border-gray-300 bg-white text-gray-800 dark:border-gray-600 dark:bg-gray-700 dark:text-gray-100'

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

  return (
    <div className="min-h-screen flex items-center justify-center p-4 bg-gradient-to-br from-blue-50 to-indigo-100 dark:from-gray-900 dark:to-slate-900">
      <div className="w-full max-w-md bg-white dark:bg-gray-800 rounded-lg shadow-lg p-6">
        <div className="flex justify-end mb-3">
          <LanguagePicker />
        </div>
        <h1 className="text-3xl font-bold text-gray-800 dark:text-gray-100 mb-1">{t('app.title')}</h1>
        <h2 className="text-xl font-semibold text-gray-700 dark:text-gray-200 mb-4">{t(`login.${mode}`)}</h2>

        <form onSubmit={handleSubmit} className="space-y-3">
          <label className="block text-sm text-gray-700 dark:text-gray-300">
            {t('login.email')}
            <input
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className={`${inputClass} mt-1`}
            />
          </label>

          {mode !== 'reset' && (
            <label className="block text-sm text-gray-700 dark:text-gray-300">
              {t('login.password')}
              <input
                type="password"
                required
                autoComplete={mode === 'signup' ? 'new-password' : 'current-password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className={`${inputClass} mt-1`}
              />
              {mode === 'signup' && (
                <span className="block text-xs text-gray-500 dark:text-gray-400 mt-1">{t('login.passwordHint')}</span>
              )}
            </label>
          )}

          {error && (
            <p role="alert" className="text-sm text-amber-700 dark:text-amber-300">
              {t(error)}
            </p>
          )}
          {message && (
            <p aria-live="polite" className="text-sm text-green-700 dark:text-green-300">
              {t(message)}
            </p>
          )}

          <button
            type="submit"
            disabled={busy}
            className="w-full min-h-[44px] py-3 px-4 rounded-lg font-medium bg-indigo-600 text-white hover:bg-indigo-700 disabled:opacity-60 disabled:cursor-not-allowed transition-colors"
          >
            {busy ? t('login.wait') : t(`login.btn.${mode}`)}
          </button>
        </form>

        {mode !== 'reset' && (
          <button
            type="button"
            disabled={busy}
            onClick={() => run(() => signInWithPopup(auth, googleProvider))}
            className="w-full mt-3 min-h-[44px] py-3 px-4 rounded-lg font-medium border border-gray-300 bg-white text-gray-800 hover:bg-gray-100 disabled:opacity-60 dark:border-gray-600 dark:bg-gray-700 dark:text-gray-100 dark:hover:bg-gray-600 transition-colors"
          >
            {t('login.google')}
          </button>
        )}

        <div className="mt-4 flex flex-col gap-1 text-sm">
          {mode === 'signin' && (
            <>
              <button type="button" onClick={() => switchMode('reset')} className="min-h-[44px] text-left text-indigo-600 hover:underline dark:text-indigo-300">
                {t('login.forgot')}
              </button>
              <button type="button" onClick={() => switchMode('signup')} className="min-h-[44px] text-left text-indigo-600 hover:underline dark:text-indigo-300">
                {t('login.new')}
              </button>
            </>
          )}
          {mode !== 'signin' && (
            <button type="button" onClick={() => switchMode('signin')} className="min-h-[44px] text-left text-indigo-600 hover:underline dark:text-indigo-300">
              {t('login.back')}
            </button>
          )}
        </div>
      </div>
    </div>
  )
}

export default LoginScreen