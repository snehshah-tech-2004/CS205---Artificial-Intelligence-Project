import { useState } from 'react'
import { useHealthData } from '../context/HealthDataContext'
import { getTodayFormatted } from '../utils/helpers'

const QUALITY_LABELS = {
  1: 'Very Poor',
  2: 'Poor',
  3: 'Okay',
  4: 'Good',
  5: 'Great',
}

function calcHours(bedtime, wakeTime) {
  const [bh, bm] = bedtime.split(':').map(Number)
  const [wh, wm] = wakeTime.split(':').map(Number)
  const minutes = (wh * 60 + wm - (bh * 60 + bm) + 1440) % 1440
  return minutes / 60
}

const inputClass =
  'w-full min-h-[44px] px-3 py-2 rounded-lg border border-gray-300 bg-white text-gray-800 dark:border-gray-600 dark:bg-gray-700 dark:text-gray-100 dark:[color-scheme:dark]'

function SleepTracker() {
  const { sleepEntries, addSleepEntry, deleteSleepEntry } = useHealthData()
  const [bedtime, setBedtime] = useState('23:00')
  const [wakeTime, setWakeTime] = useState('07:00')
  const [quality, setQuality] = useState(null)
  const [error, setError] = useState('')

  const hours = bedtime && wakeTime ? calcHours(bedtime, wakeTime) : 0

  const handleSubmit = () => {
    if (!bedtime || !wakeTime) {
      setError('Please enter both bedtime and wake time.')
      return
    }
    if (hours === 0) {
      setError('Bedtime and wake time cannot be the same.')
      return
    }
    if (!quality) {
      setError('Please choose a sleep quality.')
      return
    }

    const now = new Date()
    addSleepEntry({
      id: Date.now(),
      bedtime,
      wakeTime,
      hours: Number(hours.toFixed(1)),
      quality,
      timestamp: now.toISOString(),
      date: getTodayFormatted(),
      time: now.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' }),
    })
    setQuality(null)
    setError('')
  }

  return (
    <div className="bg-white dark:bg-gray-800 rounded-lg shadow-lg p-4 sm:p-6">
      <h2 className="text-2xl font-semibold text-gray-800 dark:text-gray-100 mb-4">
        Sleep Tracker
      </h2>
      <p className="text-gray-600 dark:text-gray-300 mb-4">
        Log last night&apos;s sleep. Hours are calculated for you, even if you slept past midnight.
      </p>

      <div className="grid grid-cols-2 gap-3 mb-4">
        <label className="text-sm text-gray-700 dark:text-gray-300">
          Bedtime
          <input
            type="time"
            value={bedtime}
            onChange={(e) => setBedtime(e.target.value)}
            className={`${inputClass} mt-1`}
          />
        </label>
        <label className="text-sm text-gray-700 dark:text-gray-300">
          Wake time
          <input
            type="time"
            value={wakeTime}
            onChange={(e) => setWakeTime(e.target.value)}
            className={`${inputClass} mt-1`}
          />
        </label>
      </div>

      <p className="mb-4 text-lg font-semibold text-indigo-700 dark:text-indigo-300">
        {hours.toFixed(1)} hours
      </p>

      <p className="text-sm text-gray-700 dark:text-gray-300 mb-2">Sleep quality</p>
      <div className="grid grid-cols-5 gap-1 sm:gap-2 mb-4">
        {[1, 2, 3, 4, 5].map((q) => (
          <button
            key={q}
            onClick={() => setQuality(q)}
            className={`min-h-[44px] py-2 px-0.5 sm:px-1 rounded-lg font-semibold border transition-colors ${
              quality === q
                ? 'bg-indigo-600 text-white border-indigo-600'
                : 'bg-gray-50 text-gray-800 border-gray-300 hover:bg-gray-100 dark:bg-gray-700 dark:text-gray-100 dark:border-gray-600 dark:hover:bg-gray-600'
            }`}
          >
            <div className="text-base sm:text-lg">{q}</div>
            <div
              className={`text-[10px] sm:text-xs mt-1 leading-tight ${
                quality === q ? 'text-white' : 'text-gray-600 dark:text-gray-300'
              }`}
            >
              {QUALITY_LABELS[q]}
            </div>
          </button>
        ))}
      </div>

      {error && <p className="mb-3 text-sm text-amber-700 dark:text-amber-300">{error}</p>}

      <button
        onClick={handleSubmit}
        className="w-full mb-6 min-h-[44px] py-3 px-4 rounded-lg font-medium bg-indigo-600 text-white hover:bg-indigo-700 transition-colors"
      >
        Save sleep
      </button>

      <div className="space-y-2 max-h-64 overflow-y-auto">
        {sleepEntries.length === 0 ? (
          <p className="text-gray-500 dark:text-gray-400 text-center py-4">
            No sleep logged yet.
          </p>
        ) : (
          [...sleepEntries]
            .sort((a, b) => b.id - a.id)
            .map((entry) => (
              <div
                key={entry.id}
                className="flex flex-col gap-2 sm:flex-row sm:justify-between sm:items-center p-3 bg-gray-50 dark:bg-gray-700 rounded-lg"
              >
                <div className="min-w-0">
                  <span className="font-medium text-gray-800 dark:text-gray-100">
                    {entry.hours}h – {QUALITY_LABELS[entry.quality]}
                  </span>
                  <span className="text-gray-500 dark:text-gray-300 text-sm sm:ml-2 block sm:inline">
                    • {entry.bedtime} → {entry.wakeTime} • {entry.date}
                  </span>
                </div>
                <button
                  onClick={() => {
                    if (window.confirm('Delete this sleep entry?')) {
                      deleteSleepEntry(entry.id)
                    }
                  }}
                  className="self-start sm:self-auto min-h-[44px] text-red-500 hover:text-red-700 dark:text-red-400 dark:hover:text-red-300 font-medium text-sm px-3 py-2 rounded hover:bg-red-50 dark:hover:bg-red-950/50 transition-colors"
                >
                  Delete
                </button>
              </div>
            ))
        )}
      </div>
    </div>
  )
}

export default SleepTracker