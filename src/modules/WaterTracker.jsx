import { useState } from 'react'
import { useHealthData } from '../context/HealthDataContext'
import { useLanguage } from '../i18n/LanguageContext'
import { getTodayFormatted } from '../utils/helpers'

const inputClass =
  'w-full min-h-[44px] px-3 py-2 rounded-lg border border-gray-300 bg-white text-gray-800 dark:border-gray-600 dark:bg-gray-700 dark:text-gray-100'

const quickButtonClass =
  'min-h-[44px] py-2 px-3 rounded-lg font-semibold border bg-gray-50 text-gray-800 border-gray-300 hover:bg-gray-100 dark:bg-gray-700 dark:text-gray-100 dark:border-gray-600 dark:hover:bg-gray-600 transition-colors'

function WaterTracker() {
  const { t } = useLanguage()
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
      setError('water.errAmount')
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
      setError('water.errGoal')
      return
    }
    setWaterGoal(goal)
    setGoalInput('')
    setError('')
  }

  return (
    <div className="bg-white dark:bg-gray-800 rounded-lg shadow-lg p-4 sm:p-6">
      <h2 className="text-2xl font-semibold text-gray-800 dark:text-gray-100 mb-4">
        {t('water.title')}
      </h2>

      <p className="text-lg font-semibold text-indigo-700 dark:text-indigo-300 mb-2">
        {t('water.progress', { total, goal: waterGoal, percent })}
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
        <p className="mb-4 text-sm text-green-700 dark:text-green-300">{t('water.reached')}</p>
      )}

      <div className="grid grid-cols-2 gap-2 mb-3">
        <button onClick={() => addWater(250)} className={quickButtonClass}>{t('water.add250')}</button>
        <button onClick={() => addWater(500)} className={quickButtonClass}>{t('water.add500')}</button>
      </div>

      <div className="flex gap-2 mb-3">
        <input
          type="number"
          min="1"
          max="5000"
          value={custom}
          onChange={(e) => setCustom(e.target.value)}
          placeholder={t('water.customPlaceholder')}
          aria-label={t('water.customLabel')}
          className={inputClass}
        />
        <button
          onClick={() => addWater(Number(custom))}
          className="min-h-[44px] px-4 rounded-lg font-medium bg-indigo-600 text-white hover:bg-indigo-700 transition-colors"
        >
          {t('water.add')}
        </button>
      </div>

      <div className="flex gap-2 mb-3">
        <input
          type="number"
          min="500"
          max="10000"
          value={goalInput}
          onChange={(e) => setGoalInput(e.target.value)}
          placeholder={t('water.goalPlaceholder', { goal: waterGoal })}
          aria-label={t('water.goalLabel')}
          className={inputClass}
        />
        <button
          onClick={saveGoal}
          className="min-h-[44px] px-4 rounded-lg font-medium border border-gray-300 bg-gray-50 text-gray-800 hover:bg-gray-100 dark:bg-gray-700 dark:text-gray-100 dark:border-gray-600 dark:hover:bg-gray-600 transition-colors"
        >
          {t('water.setGoal')}
        </button>
      </div>

      {error && <p className="mb-3 text-sm text-amber-700 dark:text-amber-300">{t(error)}</p>}

      <div className="space-y-2 max-h-48 overflow-y-auto">
        {todayEntries.length === 0 ? (
          <p className="text-gray-500 dark:text-gray-400 text-center py-4">{t('water.empty')}</p>
        ) : (
          [...todayEntries]
            .sort((a, b) => b.id - a.id)
            .map((entry) => (
              <div
                key={entry.id}
                className="flex justify-between items-center p-3 bg-gray-50 dark:bg-gray-700 rounded-lg"
              >
                <span className="font-medium text-gray-800 dark:text-gray-100">
                  {t('water.entry', { ml: entry.ml })}
                  <span className="text-gray-500 dark:text-gray-300 text-sm ml-2">• {entry.time}</span>
                </span>
                <button
                  onClick={() => deleteWaterEntry(entry.id)}
                  className="min-h-[44px] text-red-500 hover:text-red-700 dark:text-red-400 dark:hover:text-red-300 font-medium text-sm px-3 py-2 rounded hover:bg-red-50 dark:hover:bg-red-950/50 transition-colors"
                >
                  {t('common.delete')}
                </button>
              </div>
            ))
        )}
      </div>
    </div>
  )
}

export default WaterTracker