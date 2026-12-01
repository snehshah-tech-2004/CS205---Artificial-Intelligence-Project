import { useState } from 'react'
import { useHealthData } from '../context/HealthDataContext'
import { useLanguage } from '../i18n/LanguageContext'
import { getTodayFormatted } from '../utils/helpers'

const MEAL_TYPES = ['Breakfast', 'Lunch', 'Dinner', 'Snack']

const inputClass =
  'w-full min-h-[44px] px-3 py-2 rounded-lg border border-gray-300 bg-white text-gray-800 dark:border-gray-600 dark:bg-gray-700 dark:text-gray-100'

function MealTracker() {
  const { t } = useLanguage()
  const { mealEntries, addMealEntry, deleteMealEntry, calorieGoal, setCalorieGoal } = useHealthData()
  const [mealType, setMealType] = useState(MEAL_TYPES[0])
  const [name, setName] = useState('')
  const [calories, setCalories] = useState('')
  const [goalInput, setGoalInput] = useState('')
  const [error, setError] = useState('')

  const today = getTodayFormatted()
  const todayEntries = mealEntries.filter((entry) => entry.date === today)
  const total = todayEntries.reduce((sum, entry) => sum + entry.calories, 0)
  const percent = Math.min(100, Math.round((total / calorieGoal) * 100))

  const handleSubmit = () => {
    const cal = Number(calories)

    if (!name.trim()) {
      setError('meal.errName')
      return
    }
    if (!Number.isFinite(cal) || cal < 1 || cal > 5000) {
      setError('meal.errCalories')
      return
    }

    const now = new Date()
    addMealEntry({
      id: Date.now(),
      mealType,
      name: name.trim(),
      calories: Math.round(cal),
      timestamp: now.toISOString(),
      date: today,
      time: now.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' }),
    })
    setName('')
    setCalories('')
    setError('')
  }

  const saveGoal = () => {
    const goal = Number(goalInput)
    if (!Number.isInteger(goal) || goal < 500 || goal > 10000) {
      setError('meal.errGoal')
      return
    }
    setCalorieGoal(goal)
    setGoalInput('')
    setError('')
  }

  return (
    <div className="bg-white dark:bg-gray-800 rounded-lg shadow-lg p-4 sm:p-6">
      <h2 className="text-2xl font-semibold text-gray-800 dark:text-gray-100 mb-4">
        {t('meal.title')}
      </h2>

      <p className="text-lg font-semibold text-indigo-700 dark:text-indigo-300 mb-2">
        {t('meal.progress', { total, goal: calorieGoal, percent })}
      </p>
      <div
        role="progressbar"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={percent}
        className="w-full h-3 mb-2 rounded-full bg-gray-200 dark:bg-gray-700 overflow-hidden"
      >
        <div className="h-full bg-indigo-600 transition-all" style={{ width: `${percent}%` }} />
      </div>
      {total > calorieGoal && (
        <p className="mb-2 text-sm text-gray-600 dark:text-gray-300">
          {t('meal.over', { amount: total - calorieGoal })}
        </p>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mt-4 mb-3">
        <label className="text-sm text-gray-700 dark:text-gray-300">
          {t('meal.meal')}
          <select value={mealType} onChange={(e) => setMealType(e.target.value)} className={`${inputClass} mt-1`}>
            {MEAL_TYPES.map((tp) => (
              <option key={tp} value={tp}>{t(`meal.type.${tp}`)}</option>
            ))}
          </select>
        </label>
        <label className="text-sm text-gray-700 dark:text-gray-300">
          {t('meal.calories')}
          <input
            type="number"
            min="1"
            max="5000"
            value={calories}
            onChange={(e) => setCalories(e.target.value)}
            className={`${inputClass} mt-1`}
          />
        </label>
      </div>

      <input
        type="text"
        maxLength={60}
        value={name}
        onChange={(e) => setName(e.target.value)}
        placeholder={t('meal.namePlaceholder')}
        aria-label={t('meal.nameLabel')}
        className={`${inputClass} mb-3`}
      />

      <button
        onClick={handleSubmit}
        className="w-full mb-3 min-h-[44px] py-3 px-4 rounded-lg font-medium bg-indigo-600 text-white hover:bg-indigo-700 transition-colors"
      >
        {t('meal.save')}
      </button>

      <div className="flex gap-2 mb-3">
        <input
          type="number"
          min="500"
          max="10000"
          value={goalInput}
          onChange={(e) => setGoalInput(e.target.value)}
          placeholder={t('meal.goalPlaceholder', { goal: calorieGoal })}
          aria-label={t('meal.goalLabel')}
          className={inputClass}
        />
        <button
          onClick={saveGoal}
          className="min-h-[44px] px-4 rounded-lg font-medium border border-gray-300 bg-gray-50 text-gray-800 hover:bg-gray-100 dark:bg-gray-700 dark:text-gray-100 dark:border-gray-600 dark:hover:bg-gray-600 transition-colors"
        >
          {t('meal.setGoal')}
        </button>
      </div>

      {error && <p className="mb-3 text-sm text-amber-700 dark:text-amber-300">{t(error)}</p>}

      <div className="space-y-2 max-h-56 overflow-y-auto">
        {todayEntries.length === 0 ? (
          <p className="text-gray-500 dark:text-gray-400 text-center py-4">{t('meal.empty')}</p>
        ) : (
          [...todayEntries]
            .sort((a, b) => b.id - a.id)
            .map((entry) => (
              <div
                key={entry.id}
                className="flex flex-col gap-2 sm:flex-row sm:justify-between sm:items-center p-3 bg-gray-50 dark:bg-gray-700 rounded-lg"
              >
                <div className="min-w-0">
                  <span className="font-medium text-gray-800 dark:text-gray-100 break-words">
                    {t('meal.entry', { type: t(`meal.type.${entry.mealType}`), name: entry.name })}
                  </span>
                  <span className="text-gray-500 dark:text-gray-300 text-sm sm:ml-2 block sm:inline">
                    • {t('meal.entryMeta', { calories: entry.calories, time: entry.time })}
                  </span>
                </div>
                <button
                  onClick={() => {
                    if (window.confirm(t('meal.deleteConfirm'))) {
                      deleteMealEntry(entry.id)
                    }
                  }}
                  className="self-start sm:self-auto min-h-[44px] text-red-500 hover:text-red-700 dark:text-red-400 dark:hover:text-red-300 font-medium text-sm px-3 py-2 rounded hover:bg-red-50 dark:hover:bg-red-950/50 transition-colors"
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

export default MealTracker