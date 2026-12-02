import { useEffect, useRef, useState } from 'react'
import { useHealthData } from '../context/HealthDataContext'
import { useLanguage } from '../i18n/LanguageContext'
import { getTodayFormatted } from '../utils/helpers'
import { CardHeader } from './Ui'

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
  const { t, language } = useLanguage()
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
        new Notification(t('reminder.notifyTitle'), { body: t('reminder.notifyBody') })
      }
    }

    check()
    const timer = setInterval(check, 30000)
    return () => clearInterval(timer)
  }, [settings, permission, moodEntries, language])

  const turnOn = async () => {
    if (typeof Notification === 'undefined') return
    const result = await Notification.requestPermission()
    setPermission(result)
    if (result === 'granted') setSettings({ ...settings, enabled: true })
  }

  const toggle = () => {
    if (settings.enabled) setSettings({ ...settings, enabled: false })
    else turnOn()
  }

  const statusText = () => {
    if (permission === 'unsupported') return t('reminder.unsupported')
    if (permission === 'denied') return t('reminder.blocked')
    if (settings.enabled && permission === 'granted') return t('reminder.statusOn', { time: settings.time })
    return t('reminder.statusOff')
  }

  return (
    <div className="card">
      <div className="grid grid-cols-1 items-center gap-5 lg:grid-cols-[1fr_auto]">
        <div className="[&>div]:mb-0">
          <CardHeader emoji="🔔" title={t('reminder.title')} subtitle={t('reminder.intro')} />
        </div>

        <div className="flex flex-wrap items-end gap-4 lg:justify-end">
          <label className="block">
            <span className="field-label">{t('reminder.time')}</span>
            <input
              type="time"
              value={settings.time}
              onChange={(e) => setSettings({ ...settings, time: e.target.value })}
              className="field w-40"
            />
          </label>

          <div className="flex min-h-[44px] items-center gap-4 rounded-2xl border border-black/5 bg-gray-50/70 px-4 dark:border-white/10 dark:bg-white/5">
            <p aria-live="polite" className="text-sm font-medium text-gray-700 dark:text-gray-200">
              {statusText()}
            </p>
            <button
              type="button"
              role="switch"
              aria-checked={settings.enabled}
              aria-label={settings.enabled ? t('reminder.off') : t('reminder.on')}
              title={settings.enabled ? t('reminder.off') : t('reminder.on')}
              onClick={toggle}
              disabled={!settings.enabled && (permission === 'unsupported' || !settings.time)}
              className="flex h-11 shrink-0 items-center disabled:cursor-not-allowed disabled:opacity-50"
            >
              <span
                className={`relative h-7 w-12 rounded-full transition-colors ${
                  settings.enabled ? 'bg-indigo-600' : 'bg-gray-300 dark:bg-gray-600'
                }`}
              >
                <span
                  className={`absolute left-0.5 top-0.5 h-6 w-6 rounded-full bg-white shadow transition-transform ${
                    settings.enabled ? 'translate-x-5' : ''
                  }`}
                />
              </span>
            </button>
          </div>
        </div>
      </div>

      <p className="mt-4 text-xs text-gray-500 dark:text-gray-400">{t('reminder.note')}</p>
    </div>
  )
}

export default ReminderSettings