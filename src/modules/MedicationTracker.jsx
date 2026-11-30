import { useEffect, useRef, useState } from 'react'
import { useHealthData } from '../context/HealthDataContext'
import { getTodayFormatted } from '../utils/helpers'

const inputClass =
  'w-full min-h-[44px] px-3 py-2 rounded-lg border border-gray-300 bg-white text-gray-800 dark:border-gray-600 dark:bg-gray-700 dark:text-gray-100 dark:[color-scheme:dark]'

const PERMISSION_TEXT = {
  granted: 'Reminders are on.',
  denied: 'Reminders are blocked. Allow notifications for this site in your browser settings.',
  default: 'Reminders are off.',
  unsupported: 'This browser does not support notifications.',
}

function MedicationTracker() {
  const { medications, doseLogs, addMedication, deleteMedication, addDoseLog, deleteDoseLog } = useHealthData()
  const [name, setName] = useState('')
  const [dosage, setDosage] = useState('')
  const [times, setTimes] = useState(['08:00'])
  const [error, setError] = useState('')
  const [permission, setPermission] = useState(
    typeof Notification === 'undefined' ? 'unsupported' : Notification.permission
  )
  const notified = useRef(new Set())

  const today = getTodayFormatted()

  const findLog = (medId, time) =>
    doseLogs.find((log) => log.medId === medId && log.date === today && log.scheduledTime === time)

  const totalDoses = medications.reduce((sum, med) => sum + med.times.length, 0)
  const takenDoses = medications.reduce(
    (sum, med) => sum + med.times.filter((time) => findLog(med.id, time)).length,
    0
  )

  useEffect(() => {
    if (permission !== 'granted') return

    const check = () => {
      const hhmm = new Date().toTimeString().slice(0, 5)
      medications.forEach((med) => {
        med.times.forEach((time) => {
          const key = `${today}-${med.id}-${time}`
          const taken = doseLogs.some(
            (log) => log.medId === med.id && log.date === today && log.scheduledTime === time
          )
          if (time === hhmm && !taken && !notified.current.has(key)) {
            notified.current.add(key)
            new Notification(`Time to take ${med.name}`, { body: `${med.dosage} • scheduled for ${time}` })
          }
        })
      })
    }

    check()
    const timer = setInterval(check, 30000)
    return () => clearInterval(timer)
  }, [permission, medications, doseLogs, today])

  const enableReminders = async () => {
    if (typeof Notification === 'undefined') return
    setPermission(await Notification.requestPermission())
  }

  const changeTime = (index, value) => {
    setTimes(times.map((t, i) => (i === index ? value : t)))
  }

  const handleSubmit = () => {
    if (!name.trim()) {
      setError('Please enter the medication name.')
      return
    }
    if (!dosage.trim()) {
      setError('Please enter the dosage, for example 500 mg.')
      return
    }
    if (times.some((t) => !t)) {
      setError('Please fill in every time.')
      return
    }
    if (new Set(times).size !== times.length) {
      setError('Each time must be different.')
      return
    }

    addMedication({
      id: Date.now(),
      name: name.trim(),
      dosage: dosage.trim(),
      times: [...times].sort(),
    })
    setName('')
    setDosage('')
    setTimes(['08:00'])
    setError('')
  }

  const toggleDose = (med, time) => {
    const log = findLog(med.id, time)
    if (log) {
      deleteDoseLog(log.id)
      return
    }
    const now = new Date()
    addDoseLog({
      id: Date.now(),
      medId: med.id,
      date: today,
      scheduledTime: time,
      time: now.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' }),
    })
  }

  return (
    <div className="bg-white dark:bg-gray-800 rounded-lg shadow-lg p-4 sm:p-6">
      <h2 className="text-2xl font-semibold text-gray-800 dark:text-gray-100 mb-4">
        Medication Reminders
      </h2>

      <p className="text-lg font-semibold text-indigo-700 dark:text-indigo-300 mb-4">
        Today: {takenDoses} / {totalDoses} doses taken
      </p>

      <div className="mb-6">
        <button
          onClick={enableReminders}
          disabled={permission === 'granted' || permission === 'unsupported'}
          className="min-h-[44px] px-4 rounded-lg font-medium border border-gray-300 bg-gray-50 text-gray-800 hover:bg-gray-100 disabled:opacity-60 disabled:cursor-not-allowed dark:bg-gray-700 dark:text-gray-100 dark:border-gray-600 dark:hover:bg-gray-600 transition-colors"
        >
          Enable reminders
        </button>
        <p className="mt-2 text-sm text-gray-600 dark:text-gray-300">{PERMISSION_TEXT[permission]}</p>
        <p className="text-xs text-gray-500 dark:text-gray-400">
          Reminders only appear while this app is open in a browser tab.
        </p>
      </div>

      <div className="space-y-2 mb-6">
        {medications.length === 0 ? (
          <p className="text-gray-500 dark:text-gray-400 text-center py-4">
            No medications added yet.
          </p>
        ) : (
          medications.map((med) => (
            <div key={med.id} className="p-3 bg-gray-50 dark:bg-gray-700 rounded-lg">
              <div className="flex justify-between items-start gap-2 mb-2">
                <div className="min-w-0">
                  <p className="font-medium text-gray-800 dark:text-gray-100 break-words">{med.name}</p>
                  <p className="text-sm text-gray-600 dark:text-gray-300 break-words">{med.dosage}</p>
                </div>
                <button
                  onClick={() => {
                    if (window.confirm(`Delete ${med.name} and its history?`)) {
                      deleteMedication(med.id)
                    }
                  }}
                  className="min-h-[44px] text-red-500 hover:text-red-700 dark:text-red-400 dark:hover:text-red-300 font-medium text-sm px-3 py-2 rounded hover:bg-red-50 dark:hover:bg-red-950/50 transition-colors"
                >
                  Delete
                </button>
              </div>
              <div className="flex flex-wrap gap-2">
                {med.times.map((time) => {
                  const log = findLog(med.id, time)
                  return (
                    <button
                      key={time}
                      onClick={() => toggleDose(med, time)}
                      aria-pressed={Boolean(log)}
                      className={`min-h-[44px] px-3 rounded-lg text-sm font-medium border transition-colors ${
                        log
                          ? 'bg-green-600 text-white border-green-600'
                          : 'bg-white text-gray-800 border-gray-300 hover:bg-gray-100 dark:bg-gray-800 dark:text-gray-100 dark:border-gray-600 dark:hover:bg-gray-600'
                      }`}
                    >
                      {log ? `✓ ${time} (taken ${log.time})` : `${time} – mark taken`}
                    </button>
                  )
                })}
              </div>
            </div>
          ))
        )}
      </div>

      <h3 className="text-lg font-semibold text-gray-800 dark:text-gray-100 mb-3">Add medication</h3>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-3">
        <input
          type="text"
          maxLength={60}
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Name"
          aria-label="Medication name"
          className={inputClass}
        />
        <input
          type="text"
          maxLength={40}
          value={dosage}
          onChange={(e) => setDosage(e.target.value)}
          placeholder="Dosage, e.g. 500 mg"
          aria-label="Dosage"
          className={inputClass}
        />
      </div>

      <div className="space-y-2 mb-3">
        {times.map((time, index) => (
          <div key={index} className="flex gap-2">
            <input
              type="time"
              value={time}
              onChange={(e) => changeTime(index, e.target.value)}
              aria-label={`Time ${index + 1}`}
              className={inputClass}
            />
            {times.length > 1 && (
              <button
                onClick={() => setTimes(times.filter((_, i) => i !== index))}
                className="min-h-[44px] px-3 rounded-lg border border-gray-300 text-gray-700 hover:bg-gray-100 dark:border-gray-600 dark:text-gray-200 dark:hover:bg-gray-700 transition-colors"
                aria-label={`Remove time ${index + 1}`}
              >
                ✕
              </button>
            )}
          </div>
        ))}
        {times.length < 4 && (
          <button
            onClick={() => setTimes([...times, ''])}
            className="min-h-[44px] px-3 text-sm font-medium text-indigo-600 dark:text-indigo-300 hover:underline"
          >
            + Add another time
          </button>
        )}
      </div>

      {error && <p className="mb-3 text-sm text-amber-700 dark:text-amber-300">{error}</p>}

      <button
        onClick={handleSubmit}
        className="w-full min-h-[44px] py-3 px-4 rounded-lg font-medium bg-indigo-600 text-white hover:bg-indigo-700 transition-colors"
      >
        Save medication
      </button>
    </div>
  )
}

export default MedicationTracker