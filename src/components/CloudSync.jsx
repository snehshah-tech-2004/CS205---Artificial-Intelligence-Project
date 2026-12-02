import { useEffect, useRef, useState } from 'react'
import { doc, getDoc, setDoc } from 'firebase/firestore'
import { signOut } from 'firebase/auth'
import { auth, db } from '../firebase'
import { useHealthData } from '../context/HealthDataContext'
import { useLanguage } from '../i18n/LanguageContext'
import { useDismiss } from '../utils/useDismiss'
import { Icon } from './Icons'

const LOCAL_KEY = 'healthTrackingData'
const SYNCED_UID_KEY = 'syncedUid'

const list = (value) => (Array.isArray(value) ? value : [])

const mergeById = (local, cloud) =>
  [...new Map([...cloud, ...local].map((item) => [item.id, item])).values()]

function CloudSync({ user, children }) {
  const { t } = useLanguage()
  const {
    moodEntries,
    sleepEntries,
    waterEntries,
    waterGoal,
    exerciseEntries,
    mealEntries,
    calorieGoal,
    medications,
    doseLogs,
    setAllData,
  } = useHealthData()
  const [status, setStatus] = useState('loading')
  const [ready, setReady] = useState(false)
  const [online, setOnline] = useState(navigator.onLine)
  const [menuOpen, setMenuOpen] = useState(false)
  const menuRef = useRef(null)
  useDismiss(menuRef, menuOpen, () => setMenuOpen(false))

  useEffect(() => {
    const goOnline = () => setOnline(true)
    const goOffline = () => setOnline(false)
    window.addEventListener('online', goOnline)
    window.addEventListener('offline', goOffline)
    return () => {
      window.removeEventListener('online', goOnline)
      window.removeEventListener('offline', goOffline)
    }
  }, [])

  // On login: merge cloud data with this device's data, then upload the result
  useEffect(() => {
    let cancelled = false

    async function initialSync() {
      try {
        const snap = await getDoc(doc(db, 'users', user.uid))
        if (cancelled) return

        const cloud = snap.exists() ? snap.data() : {}
        const syncedUid = localStorage.getItem(SYNCED_UID_KEY)
        const keepLocal = !syncedUid || syncedUid === user.uid

        const merged = {
          moodEntries: mergeById(keepLocal ? moodEntries : [], list(cloud.moodEntries)),
          sleepEntries: mergeById(keepLocal ? sleepEntries : [], list(cloud.sleepEntries)),
          waterEntries: mergeById(keepLocal ? waterEntries : [], list(cloud.waterEntries)),
          waterGoal: cloud.waterGoal || (keepLocal ? waterGoal : 2000),
          exerciseEntries: mergeById(keepLocal ? exerciseEntries : [], list(cloud.exerciseEntries)),
          mealEntries: mergeById(keepLocal ? mealEntries : [], list(cloud.mealEntries)),
          calorieGoal: cloud.calorieGoal || (keepLocal ? calorieGoal : 2000),
          medications: mergeById(keepLocal ? medications : [], list(cloud.medications)),
          doseLogs: mergeById(keepLocal ? doseLogs : [], list(cloud.doseLogs)),
        }

        setAllData(
          merged.moodEntries,
          merged.sleepEntries,
          merged.waterEntries,
          merged.waterGoal,
          merged.exerciseEntries,
          merged.mealEntries,
          merged.calorieGoal,
          merged.medications,
          merged.doseLogs
        )
        await setDoc(doc(db, 'users', user.uid), { ...merged, lastSaved: new Date().toISOString() })
        if (cancelled) return

        localStorage.setItem(SYNCED_UID_KEY, user.uid)
        setReady(true)
        setStatus('synced')
      } catch (error) {
        console.error('Cloud sync failed:', error)
        if (!cancelled) setStatus('error')
      }
    }

    initialSync()
    return () => {
      cancelled = true
    }
  }, [user.uid])

  // After that: save to the cloud shortly after every change
  useEffect(() => {
    if (!ready) return

    setStatus('saving')
    const timer = setTimeout(async () => {
      try {
        await setDoc(doc(db, 'users', user.uid), {
          moodEntries,
          sleepEntries,
          waterEntries,
          waterGoal,
          exerciseEntries,
          mealEntries,
          calorieGoal,
          medications,
          doseLogs,
          lastSaved: new Date().toISOString(),
        })
        setStatus('synced')
      } catch (error) {
        console.error('Cloud save failed:', error)
        setStatus('error')
      }
    }, 1000)

    return () => clearTimeout(timer)
  }, [ready, moodEntries, sleepEntries, waterEntries, waterGoal, exerciseEntries, mealEntries, calorieGoal, medications, doseLogs])

  const handleSignOut = async () => {
    if (status !== 'synced' && !window.confirm(t('sync.signOutConfirm'))) {
      return
    }
    localStorage.removeItem(LOCAL_KEY)
    localStorage.removeItem(SYNCED_UID_KEY)
    await signOut(auth)
  }

  const statusText = () => {
    if (status === 'error') return t('sync.error')
    if (status === 'loading') return t('sync.connecting')
    if (!online) return t('sync.offline')
    if (status === 'saving') return t('sync.saving')
    return t('sync.synced')
  }

  const dotClass = () => {
    if (status === 'error') return 'bg-red-500'
    if (status === 'loading' || status === 'saving') return 'bg-amber-400 animate-pulse'
    if (!online) return 'bg-gray-400'
    return 'bg-emerald-500'
  }

  const initial = (user.displayName || user.email || '?').trim().charAt(0).toUpperCase()

  return (
    <div ref={menuRef} className="relative">
      <button
        type="button"
        onClick={() => setMenuOpen((value) => !value)}
        aria-expanded={menuOpen}
        aria-haspopup="true"
        aria-label={t('header.account')}
        title={statusText()}
        className="relative flex h-11 w-11 items-center justify-center rounded-full bg-indigo-600 text-base font-bold text-white"
      >
        {initial}
        <span
          className={`absolute -bottom-0.5 -right-0.5 h-3.5 w-3.5 rounded-full border-2 border-white dark:border-gray-900 ${dotClass()}`}
        />
      </button>

      {menuOpen && (
        <div className="popover right-0 max-h-[80vh] w-72 max-w-[calc(100vw-2rem)] animate-pop overflow-y-auto">
          <div className="px-3 py-2.5">
            <p className="break-all text-sm font-semibold text-gray-900 dark:text-gray-100">{user.email}</p>
            <p aria-live="polite" className="mt-1 flex items-center gap-2 text-xs text-gray-500 dark:text-gray-400">
              <span className={`h-2 w-2 rounded-full ${dotClass()}`} />
              {statusText()}
            </p>
          </div>
          <div className="my-1 h-px bg-black/5 dark:bg-white/10" />
          {children && <div className="sm:hidden">{children}</div>}
          <button
            type="button"
            onClick={handleSignOut}
            className="flex min-h-[44px] w-full items-center gap-3 rounded-xl px-3 py-2 text-left text-sm font-medium text-red-600 hover:bg-red-50 dark:text-red-400 dark:hover:bg-red-950/40"
          >
            <Icon name="logout" className="h-4 w-4" />
            {t('sync.signOut')}
          </button>
        </div>
      )}
    </div>
  )
}

export default CloudSync