import { useEffect, useRef, useState } from 'react'
import { useHealthData } from '../context/HealthDataContext'
import { getTodayFormatted } from '../utils/helpers'

const SETTINGS_KEY = 'moodReminder'
const LAST_KEY = 'moodReminderLast'

function loadSettings() {
  try {
    const saved = JSON.parse(localStorage.getItem(SETTINGS_KEY))
    if (saved && typeof saved.time === 'string') {
      return { enabled: Boolean(saved.enabled), time: saved.time }
    }
  } catch (error) {
    return { enabled: false, time: '20:00' }
  }
  return { enabled: false, time: '20:00' }
}

function ReminderSettings() {
  const { moodEntries } = useHealthData()
  const [settings, setSettings] = useState(loadSettings)
  const [permission, setPermission] = useState(
    typeof Notification === 'undefined' ? 'unsupported' : Notification.permission
  )
  const lastNotified = useRef(localStorage.getItem(LAST_KEY))

  useEffect(() => {
    try {
      localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings))
    } catch (error) {
      console.error('Error saving reminder settings:', error)
    }
  }, [settings])

  useEffect(() => {
    if (!settings.enabled || !settings.time || permission !== 'granted') return

    const check = () => {
      const [hours, minutes] = settings.time.split(':').map(Number)
      const due = hours * 60 + minutes
      const now = new Date()
      const current = now.getHours() * 60 + now.getMinutes()
      const today = getTodayFormatted()

      if (
        current >= due &&
        current < due + 60 &&
        lastNotified.current !== today &&
        !moodEntries.some((entry) => entry.date === today)
      ) {
        lastNotified.current = today
        localStorage.setItem(LAST_KEY, today)
        new Notification('How are you feeling?', { body: 'Take a moment to log your mood.' })
      }
    }

    check()
    const timer = setInterval(check, 30000)
    return () => clearInterval(timer)
  }, [settings, permission, moodEntries])

  const turnOn = async () => {
    if (typeof Notification === 'undefined') return
    const result = await Notification.requestPermission()
    setPermission(result)
    if (result === 'granted') setSettings({ ...settings, enabled: true })
  }

  const statusText = () => {
    if (permission === 'unsupported') return 'This browser does not support notifications.'
    if (permission === 'denied') return 'Notifications are blocked. Allow them for this site in your browser settings.'
    if (settings.enabled && permission === 'granted') return `Reminder is on for ${settings.time} each day.`
    return 'Reminder is off.'
  }

  return (
    <div className="bg-white dark:bg-gray-800 rounded-lg shadow-lg p-4 sm:p-6">
      <h2 className="text-2xl font-semibold text-gray-800 dark:text-gray-100 mb-4">
        Daily Mood Reminder
      </h2>
      <p className="text-gray-600 dark:text-gray-300 mb-4">
        Get a notification at your chosen time if you haven&apos;t logged a mood yet today.
      </p>

      <label className="block text-sm text-gray-700 dark:text-gray-300 mb-4">
        Reminder time
        <input
          type="time"
          value={settings.time}
          onChange={(e) => setSettings({ ...settings, time: e.target.value })}
          className="block mt-1 min-h-[44px] px-3 py-2 rounded-lg border border-gray-300 bg-white text-gray-800 dark:border-gray-600 dark:bg-gray-700 dark:text-gray-100 dark:[color-scheme:dark]"
        />
      </label>

      {settings.enabled ? (
        <button
          onClick={() => setSettings({ ...settings, enabled: false })}
          className="min-h-[44px] px-4 rounded-lg font-medium border border-gray-300 bg-gray-50 text-gray-800 hover:bg-gray-100 dark:bg-gray-700 dark:text-gray-100 dark:border-gray-600 dark:hover:bg-gray-600 transition-colors"
        >
          Turn off
        </button>
      ) : (
        <button
          onClick={turnOn}
          disabled={permission === 'unsupported' || !settings.time}
          className="min-h-[44px] px-4 rounded-lg font-medium bg-indigo-600 text-white hover:bg-indigo-700 disabled:opacity-60 disabled:cursor-not-allowed transition-colors"
        >
          Turn on reminder
        </button>
      )}

      <p className="mt-3 text-sm text-gray-600 dark:text-gray-300" aria-live="polite">{statusText()}</p>
      <p className="text-xs text-gray-500 dark:text-gray-400">
        Reminders only appear while this app is open in a browser tab.
      </p>
    </div>
  )
}

export default ReminderSettings