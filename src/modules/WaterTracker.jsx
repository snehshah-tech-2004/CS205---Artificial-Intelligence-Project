import { useState } from 'react'
import { useHealthData } from '../context/HealthDataContext'
import { getTodayFormatted } from '../utils/helpers'

const inputClass =
  'w-full min-h-[44px] px-3 py-2 rounded-lg border border-gray-300 bg-white text-gray-800 dark:border-gray-600 dark:bg-gray-700 dark:text-gray-100'

const quickButtonClass =
  'min-h-[44px] py-2 px-3 rounded-lg font-semibold border bg-gray-50 text-gray-800 border-gray-300 hover:bg-gray-100 dark:bg-gray-700 dark:text-gray-100 dark:border-gray-600 dark:hover:bg-gray-600 transition-colors'

function WaterTracker() {
  const { waterEntries, addWaterEntry, deleteWaterEntry, waterGoal, setWaterGoal } = useHealthData()
  const [custom, setCustom] = useState('')
  const [goalInput, setGoalInput] = useState('')
  const [error, setError] = useState('')

  const today = getTodayFormatted()
  const todayEntries = waterEntries.filter((entry) => entry.date === today)
  const total = todayEntries.reduce((sum, entry) => sum + entry.ml, 0)
  const percent = Math.min(100, Math.round((total / waterGoal) * 100))

  const addWater = (ml) => {
    if (!Number.isFinite(ml) || ml < 1 || ml > 5000) {
      setError('Enter an amount between 1 and 5000 ml.')
      return
    }
    const now = new Date()
    addWaterEntry({
      id: Date.now(),
      ml,
      timestamp: now.toISOString(),
      date: today,
      time: now.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' }),
    })
    setCustom('')
    setError('')
  }

  const saveGoal = () => {
    const goal = Number(goalInput)
    if (!Number.isInteger(goal) || goal < 500 || goal > 10000) {
      setError('Goal must be a whole number between 500 and 10000 ml.')
      return
    }
    setWaterGoal(goal)
    setGoalInput('')
    setError('')
  }

  return (
    <div className="bg-white dark:bg-gray-800 rounded-lg shadow-lg p-4 sm:p-6">
      <h2 className="text-2xl font-semibold text-gray-800 dark:text-gray-100 mb-4">
        Water Intake
      </h2>

      <p className="text-lg font-semibold text-indigo-700 dark:text-indigo-300 mb-2">
        {total} / {waterGoal} ml today ({percent}%)
      </p>
      <div
        role="progressbar"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={percent}
        className="w-full h-3 mb-4 rounded-full bg-gray-200 dark:bg-gray-700 overflow-hidden"
      >
        <div className="h-full bg-indigo-600 transition-all" style={{ width: `${percent}%` }} />
      </div>
      {total >= waterGoal && (
        <p className="mb-4 text-sm text-green-700 dark:text-green-300">Goal reached. Nice work!</p>
      )}

      <div className="grid grid-cols-2 gap-2 mb-3">
        <button onClick={() => addWater(250)} className={quickButtonClass}>+ 250 ml</button>
        <button onClick={() => addWater(500)} className={quickButtonClass}>+ 500 ml</button>
      </div>

      <div className="flex gap-2 mb-3">
        <input
          type="number"
          min="1"
          max="5000"
          value={custom}
          onChange={(e) => setCustom(e.target.value)}
          placeholder="Custom ml"
          aria-label="Custom amount in ml"
          className={inputClass}
        />
        <button
          onClick={() => addWater(Number(custom))}
          className="min-h-[44px] px-4 rounded-lg font-medium bg-indigo-600 text-white hover:bg-indigo-700 transition-colors"
        >
          Add
        </button>
      </div>

      <div className="flex gap-2 mb-3">
        <input
          type="number"
          min="500"
          max="10000"
          value={goalInput}
          onChange={(e) => setGoalInput(e.target.value)}
          placeholder={`Daily goal (now ${waterGoal} ml)`}
          aria-label="Daily goal in ml"
          className={inputClass}
        />
        <button
          onClick={saveGoal}
          className="min-h-[44px] px-4 rounded-lg font-medium border border-gray-300 bg-gray-50 text-gray-800 hover:bg-gray-100 dark:bg-gray-700 dark:text-gray-100 dark:border-gray-600 dark:hover:bg-gray-600 transition-colors"
        >
          Set goal
        </button>
      </div>

      {error && <p className="mb-3 text-sm text-amber-700 dark:text-amber-300">{error}</p>}

      <div className="space-y-2 max-h-48 overflow-y-auto">
        {todayEntries.length === 0 ? (
          <p className="text-gray-500 dark:text-gray-400 text-center py-4">
            No water logged today.
          </p>
        ) : (
          [...todayEntries]
            .sort((a, b) => b.id - a.id)
            .map((entry) => (
              <div
                key={entry.id}
                className="flex justify-between items-center p-3 bg-gray-50 dark:bg-gray-700 rounded-lg"
              >
                <span className="font-medium text-gray-800 dark:text-gray-100">
                  {entry.ml} ml
                  <span className="text-gray-500 dark:text-gray-300 text-sm ml-2">• {entry.time}</span>
                </span>
                <button
                  onClick={() => deleteWaterEntry(entry.id)}
                  className="min-h-[44px] text-red-500 hover:text-red-700 dark:text-red-400 dark:hover:text-red-300 font-medium text-sm px-3 py-2 rounded hover:bg-red-50 dark:hover:bg-red-950/50 transition-colors"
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

export default WaterTracker