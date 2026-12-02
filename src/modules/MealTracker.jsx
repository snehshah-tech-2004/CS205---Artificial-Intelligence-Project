import { useState } from 'react'
import { useHealthData } from '../context/HealthDataContext'
import { useLanguage } from '../i18n/LanguageContext'
import { getTodayFormatted } from '../utils/helpers'
import { useToast } from '../components/Toast'
import { Icon } from '../components/Icons'
import { CardHeader, DeleteButton, EmptyState, EntryRow, ErrorText, ShowMore } from '../components/Ui'

const MEAL_TYPES = ['Breakfast', 'Lunch', 'Dinner', 'Snack']
const MEAL_EMOJI = { Breakfast: '🍳', Lunch: '🥗', Dinner: '🍝', Snack: '🍎' }
const LIMIT = 3

function MealTracker() {
  const { t } = useLanguage()
  const toast = useToast()
  const { mealEntries, addMealEntry, deleteMealEntry, calorieGoal, setCalorieGoal } = useHealthData()
  const [mealType, setMealType] = useState(MEAL_TYPES[0])
  const [name, setName] = useState('')
  const [calories, setCalories] = useState('')
  const [goalInput, setGoalInput] = useState('')
  const [error, setError] = useState('')
  const [expanded, setExpanded] = useState(false)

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
    toast(t('toast.meal'))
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

  const sorted = [...todayEntries].sort((a, b) => b.id - a.id)
  const visible = expanded ? sorted : sorted.slice(0, LIMIT)

  return (
    <div className="card">
      <CardHeader emoji="🍽️" title={t('meal.title')} />

      <p className="mb-2 text-xl font-bold text-indigo-700 dark:text-indigo-300">
        {t('meal.progress', { total, goal: calorieGoal, percent })}
      </p>
      <div
        role="progressbar"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={percent}
        className="mb-2 h-3 w-full overflow-hidden rounded-full bg-gray-100 dark:bg-white/10"
      >
        <div
          className="h-full rounded-full bg-gradient-to-r from-indigo-400 to-indigo-600 transition-all duration-500"
          style={{ width: `${percent}%` }}
        />
      </div>
      {total > calorieGoal && (
        <p className="mb-2 text-sm text-gray-600 dark:text-gray-300">
          {t('meal.over', { amount: total - calorieGoal })}
        </p>
      )}

      <div className="mb-3 mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
        <label className="block">
          <span className="field-label">{t('meal.meal')}</span>
          <select value={mealType} onChange={(e) => setMealType(e.target.value)} className="field">
            {MEAL_TYPES.map((tp) => (
              <option key={tp} value={tp}>{t(`meal.type.${tp}`)}</option>
            ))}
          </select>
        </label>
        <label className="block">
          <span className="field-label">{t('meal.calories')}</span>
          <input
            type="number"
            min="1"
            max="5000"
            value={calories}
            onChange={(e) => setCalories(e.target.value)}
            className="field"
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
        className="field mb-3"
      />

      <button type="button" onClick={handleSubmit} className="btn-primary mb-4 w-full">
        {t('meal.save')}
      </button>

      <details className="group mb-4 rounded-2xl border border-black/5 bg-gray-50/70 px-4 py-3 dark:border-white/10 dark:bg-white/5">
        <summary className="flex min-h-[28px] cursor-pointer list-none items-center justify-between text-sm font-semibold text-gray-700 dark:text-gray-200 [&::-webkit-details-marker]:hidden">
          {t('common.dailyGoal')}
          <Icon name="chevron" className="h-4 w-4 transition-transform group-open:rotate-180" />
        </summary>
        <div className="mt-3 flex gap-2">
          <input
            type="number"
            min="500"
            max="10000"
            value={goalInput}
            onChange={(e) => setGoalInput(e.target.value)}
            placeholder={t('meal.goalPlaceholder', { goal: calorieGoal })}
            aria-label={t('meal.goalLabel')}
            className="field"
          />
          <button type="button" onClick={saveGoal} className="btn-ghost">
            {t('meal.setGoal')}
          </button>
        </div>
      </details>

      {error && <ErrorText>{t(error)}</ErrorText>}

      <div className="space-y-2">
        {todayEntries.length === 0 ? (
          <EmptyState emoji="🍴" text={t('meal.empty')} />
        ) : (
          <>
            {visible.map((entry) => (
              <EntryRow
                key={entry.id}
                icon={MEAL_EMOJI[entry.mealType] || '🍽️'}
                title={t('meal.entry', { type: t(`meal.type.${entry.mealType}`), name: entry.name })}
                meta={t('meal.entryMeta', { calories: entry.calories, time: entry.time })}
                actions={
                  <DeleteButton
                    onClick={() => {
                      if (window.confirm(t('meal.deleteConfirm'))) {
                        deleteMealEntry(entry.id)
                      }
                    }}
                  />
                }
              />
            ))}
            <ShowMore
              total={sorted.length}
              limit={LIMIT}
              expanded={expanded}
              onToggle={() => setExpanded((value) => !value)}
            />
          </>
        )}
      </div>
    </div>
  )
}

export default MealTracker