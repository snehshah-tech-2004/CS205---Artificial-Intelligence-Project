import { useState } from 'react'
import { useHealthData } from '../context/HealthDataContext'
import { useLanguage } from '../i18n/LanguageContext'
import { getTodayFormatted } from '../utils/helpers'
import { useToast } from '../components/Toast'
import { Icon } from '../components/Icons'
import { CardHeader, DeleteButton, EmptyState, EntryRow, ErrorText, ShowMore } from '../components/Ui'

const LIMIT = 3

function WaterTracker() {
  const { t } = useLanguage()
  const toast = useToast()
  const { waterEntries, addWaterEntry, deleteWaterEntry, waterGoal, setWaterGoal } = useHealthData()
  const [custom, setCustom] = useState('')
  const [goalInput, setGoalInput] = useState('')
  const [error, setError] = useState('')
  const [expanded, setExpanded] = useState(false)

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
    toast(t('toast.water'))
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

  const sorted = [...todayEntries].sort((a, b) => b.id - a.id)
  const visible = expanded ? sorted : sorted.slice(0, LIMIT)

  return (
    <div className="card">
      <CardHeader emoji="💧" title={t('water.title')} />

      <p className="mb-2 text-xl font-bold text-indigo-700 dark:text-indigo-300">
        {t('water.progress', { total, goal: waterGoal, percent })}
      </p>
      <div
        role="progressbar"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={percent}
        className="mb-4 h-3 w-full overflow-hidden rounded-full bg-gray-100 dark:bg-white/10"
      >
        <div
          className="h-full rounded-full bg-gradient-to-r from-indigo-400 to-indigo-600 transition-all duration-500"
          style={{ width: `${percent}%` }}
        />
      </div>
      {total >= waterGoal && (
        <p className="mb-4 rounded-xl bg-emerald-50 px-3 py-2 text-sm font-medium text-emerald-700 dark:bg-emerald-950/30 dark:text-emerald-300">
          🎉 {t('water.reached')}
        </p>
      )}

      <div className="mb-3 grid grid-cols-2 gap-2">
        <button type="button" onClick={() => addWater(250)} className="chip">
          💧 {t('water.add250')}
        </button>
        <button type="button" onClick={() => addWater(500)} className="chip">
          💧💧 {t('water.add500')}
        </button>
      </div>

      <div className="mb-4 flex gap-2">
        <input
          type="number"
          min="1"
          max="5000"
          value={custom}
          onChange={(e) => setCustom(e.target.value)}
          placeholder={t('water.customPlaceholder')}
          aria-label={t('water.customLabel')}
          className="field"
        />
        <button type="button" onClick={() => addWater(Number(custom))} className="btn-primary">
          {t('water.add')}
        </button>
      </div>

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
            placeholder={t('water.goalPlaceholder', { goal: waterGoal })}
            aria-label={t('water.goalLabel')}
            className="field"
          />
          <button type="button" onClick={saveGoal} className="btn-ghost">
            {t('water.setGoal')}
          </button>
        </div>
      </details>

      {error && <ErrorText>{t(error)}</ErrorText>}

      <div className="space-y-2">
        {todayEntries.length === 0 ? (
          <EmptyState emoji="🥤" text={t('water.empty')} />
        ) : (
          <>
            {visible.map((entry) => (
              <EntryRow
                key={entry.id}
                icon="💧"
                title={t('water.entry', { ml: entry.ml })}
                meta={entry.time}
                actions={<DeleteButton onClick={() => deleteWaterEntry(entry.id)} />}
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

export default WaterTracker