import { useState } from 'react'
import { useHealthData } from '../context/HealthDataContext'
import { getTodayFormatted } from '../utils/helpers'

const TYPES = ['Running', 'Walking', 'Cycling', 'Gym', 'Yoga', 'Swimming', 'Other']

const inputClass =
  'w-full min-h-[44px] px-3 py-2 rounded-lg border border-gray-300 bg-white text-gray-800 dark:border-gray-600 dark:bg-gray-700 dark:text-gray-100 dark:[color-scheme:dark]'

function ExerciseTracker() {
  const { exerciseEntries, addExerciseEntry, deleteExerciseEntry } = useHealthData()
  const [type, setType] = useState(TYPES[0])
  const [duration, setDuration] = useState('')
  const [calories, setCalories] = useState('')
  const [notes, setNotes] = useState('')
  const [error, setError] = useState('')

  const weekStart = Date.now() - 7 * 24 * 60 * 60 * 1000
  const weekEntries = exerciseEntries.filter((entry) => entry.id >= weekStart)
  const weekMinutes = weekEntries.reduce((sum, entry) => sum + entry.duration, 0)
  const weekCalories = weekEntries.reduce((sum, entry) => sum + entry.calories, 0)

  const handleSubmit = () => {
    const dur = Number(duration)
    const cal = calories === '' ? 0 : Number(calories)

    if (!Number.isFinite(dur) || dur < 1 || dur > 600) {
      setError('Duration must be between 1 and 600 minutes.')
      return
    }
    if (!Number.isFinite(cal) || cal < 0 || cal > 5000) {
      setError('Calories must be between 0 and 5000.')
      return
    }

    const now = new Date()
    addExerciseEntry({
      id: Date.now(),
      type,
      duration: Math.round(dur),
      calories: Math.round(cal),
      notes: notes.trim(),
      timestamp: now.toISOString(),
      date: getTodayFormatted(),
      time: now.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' }),
    })
    setDuration('')
    setCalories('')
    setNotes('')
    setError('')
  }

  return (
    <div className="bg-white dark:bg-gray-800 rounded-lg shadow-lg p-4 sm:p-6">
      <h2 className="text-2xl font-semibold text-gray-800 dark:text-gray-100 mb-4">
        Exercise Log
      </h2>

      <p className="text-lg font-semibold text-indigo-700 dark:text-indigo-300 mb-4">
        Last 7 days: {weekMinutes} min • {weekCalories} kcal
      </p>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mb-3">
        <label className="text-sm text-gray-700 dark:text-gray-300">
          Type
          <select value={type} onChange={(e) => setType(e.target.value)} className={`${inputClass} mt-1`}>
            {TYPES.map((t) => (
              <option key={t} value={t}>{t}</option>
            ))}
          </select>
        </label>
        <label className="text-sm text-gray-700 dark:text-gray-300">
          Duration (min)
          <input
            type="number"
            min="1"
            max="600"
            value={duration}
            onChange={(e) => setDuration(e.target.value)}
            className={`${inputClass} mt-1`}
          />
        </label>
        <label className="text-sm text-gray-700 dark:text-gray-300">
          Calories (kcal)
          <input
            type="number"
            min="0"
            max="5000"
            value={calories}
            onChange={(e) => setCalories(e.target.value)}
            className={`${inputClass} mt-1`}
          />
        </label>
      </div>

      <input
        type="text"
        maxLength={200}
        value={notes}
        onChange={(e) => setNotes(e.target.value)}
        placeholder="Notes (optional)"
        aria-label="Notes"
        className={`${inputClass} mb-3`}
      />

      {error && <p className="mb-3 text-sm text-amber-700 dark:text-amber-300">{error}</p>}

      <button
        onClick={handleSubmit}
        className="w-full mb-6 min-h-[44px] py-3 px-4 rounded-lg font-medium bg-indigo-600 text-white hover:bg-indigo-700 transition-colors"
      >
        Save workout
      </button>

      <div className="space-y-2 max-h-64 overflow-y-auto">
        {exerciseEntries.length === 0 ? (
          <p className="text-gray-500 dark:text-gray-400 text-center py-4">
            No workouts logged yet.
          </p>
        ) : (
          [...exerciseEntries]
            .sort((a, b) => b.id - a.id)
            .map((entry) => (
              <div
                key={entry.id}
                className="flex flex-col gap-2 sm:flex-row sm:justify-between sm:items-center p-3 bg-gray-50 dark:bg-gray-700 rounded-lg"
              >
                <div className="min-w-0">
                  <span className="font-medium text-gray-800 dark:text-gray-100">
                    {entry.type} – {entry.duration} min
                  </span>
                  <span className="text-gray-500 dark:text-gray-300 text-sm sm:ml-2 block sm:inline">
                    • {entry.calories} kcal • {entry.date}
                  </span>
                  {entry.notes && (
                    <p className="text-sm text-gray-600 dark:text-gray-300 mt-1 break-words">{entry.notes}</p>
                  )}
                </div>
                <button
                  onClick={() => {
                    if (window.confirm('Delete this workout?')) {
                      deleteExerciseEntry(entry.id)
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

export default ExerciseTracker