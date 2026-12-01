import { useEffect, useState } from 'react'
import { doc, getDoc, setDoc } from 'firebase/firestore'
import { signOut } from 'firebase/auth'
import { auth, db } from '../firebase'
import { useHealthData } from '../context/HealthDataContext'

const LOCAL_KEY = 'healthTrackingData'
const SYNCED_UID_KEY = 'syncedUid'

const list = (value) => (Array.isArray(value) ? value : [])

const mergeById = (local, cloud) =>
  [...new Map([...cloud, ...local].map((item) => [item.id, item])).values()]

function CloudSync({ user }) {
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
    if (
      status !== 'synced' &&
      !window.confirm('Some changes may not be saved to the cloud yet. Signing out removes them from this device. Sign out anyway?')
    ) {
      return
    }
    localStorage.removeItem(LOCAL_KEY)
    localStorage.removeItem(SYNCED_UID_KEY)
    await signOut(auth)
  }

  const statusText = () => {
    if (status === 'error') return 'Cloud unavailable. Working on this device only. Reload to retry.'
    if (status === 'loading') return 'Connecting…'
    if (!online) return 'Offline. Changes stay on this device and sync when you are back online.'
    if (status === 'saving') return 'Saving…'
    return 'Synced'
  }

  return (
    <div className="mb-4 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-gray-600 dark:text-gray-300">
      <span className="break-all">{user.email}</span>
      <span aria-live="polite">• {statusText()}</span>
      <button
        type="button"
        onClick={handleSignOut}
        className="min-h-[44px] px-3 font-medium text-indigo-600 hover:underline dark:text-indigo-300"
      >
        Sign out
      </button>
    </div>
  )
}

export default CloudSync