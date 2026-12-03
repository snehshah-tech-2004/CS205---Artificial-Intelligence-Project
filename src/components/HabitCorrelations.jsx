import { useMemo, useState } from 'react'
import { CartesianGrid, ResponsiveContainer, Scatter, ScatterChart, Tooltip, XAxis, YAxis } from 'recharts'
import { useHealthData } from '../context/HealthDataContext'
import { useLanguage } from '../i18n/LanguageContext'
import { dailyAverages } from '../utils/analytics'
import { dailySums, pearson } from '../utils/drivers'
import { MOOD_EMOJI } from '../utils/moods'
import { axisProps, gridProps, tooltipProps } from '../utils/chartTheme'
import { CardHeader } from './Ui'

const MIN_DAYS = 5

const HABITS = [
  { id: 'exercise', entries: 'exerciseEntries', field: 'duration', unit: 'unit.min', emoji: '🏃' },
  { id: 'water', entries: 'waterEntries', field: 'ml', unit: 'unit.ml', emoji: '💧' },
  { id: 'calories', entries: 'mealEntries', field: 'calories', unit: 'unit.kcal', emoji: '🍽️' },
]

function HabitCorrelations() {
  const { t } = useLanguage()
  const health = useHealthData()
  const [habitId, setHabitId] = useState('exercise')
  const habit = HABITS.find((item) => item.id === habitId)
  const source = health[habit.entries]
  const { moodEntries } = health

  const { points, r } = useMemo(() => {
    const mood = dailyAverages(moodEntries, 'mood')
    const sums = dailySums(source, habit.field)
    const list = Object.keys(sums)
      .filter((key) => key in mood)
      .map((key) => ({ x: Math.round(sums[key]), mood: Number(mood[key].toFixed(2)) }))
    return { points: list, r: pearson(list, 'x', 'mood') }
  }, [moodEntries, source, habit.field])

  const factor = t(`hc.factor.${habit.id}`)
  let insight
  if (points.length < MIN_DAYS) {
    insight = t('hc.need', { factor, min: MIN_DAYS, count: points.length })
  } else if (r === null) {
    insight = t('hc.flat', { factor })
  } else if (Math.abs(r) < 0.2) {
    insight = t('hc.none', { factor, r: r.toFixed(2) })
  } else {
    const strength = Math.abs(r) < 0.4 ? 'weak' : Math.abs(r) < 0.6 ? 'moderate' : 'strong'
    insight = t(`hc.${r > 0 ? 'pos' : 'neg'}.${strength}`, { factor, r: r.toFixed(2) })
  }

  return (
    <div className="card">
      <CardHeader emoji="🧪" title={t('hc.title')} subtitle={t('hc.intro')} />

      <div className="mb-5 inline-flex max-w-full flex-wrap gap-1 rounded-2xl bg-gray-100 p-1 dark:bg-white/5">
        {HABITS.map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => setHabitId(item.id)}
            aria-pressed={habitId === item.id}
            className={`min-h-[40px] rounded-xl px-3.5 text-sm font-semibold transition-colors ${
              habitId === item.id
                ? 'bg-white text-indigo-700 shadow-sm dark:bg-gray-700 dark:text-indigo-200'
                : 'text-gray-600 hover:text-gray-900 dark:text-gray-300 dark:hover:text-white'
            }`}
          >
            <span aria-hidden="true">{item.emoji}</span> {t(`hc.${item.id}`)}
          </button>
        ))}
      </div>

      <p className="mb-4 rounded-2xl bg-indigo-50 px-4 py-3 text-sm text-indigo-800 dark:bg-indigo-950/50 dark:text-indigo-200">
        {insight}
      </p>

      {points.length === 0 ? (
        <p className="py-8 text-center text-sm text-gray-500 dark:text-gray-400">{t('hc.empty')}</p>
      ) : (
        <ResponsiveContainer width="100%" height={280}>
          <ScatterChart margin={{ top: 10, right: 16, bottom: 24, left: 0 }}>
            <CartesianGrid {...gridProps} />
            <XAxis
              type="number"
              dataKey="x"
              name={t(`hc.${habit.id}`)}
              unit={` ${t(habit.unit)}`}
              domain={[0, 'auto']}
              {...axisProps}
              label={{ value: t(`hc.axis.${habit.id}`), position: 'bottom', fill: 'var(--chart-axis)', fontSize: 12 }}
            />
            <YAxis
              type="number"
              dataKey="mood"
              name={t('corr.moodName')}
              domain={[1, 5]}
              ticks={[1, 2, 3, 4, 5]}
              width={36}
              {...axisProps}
              tick={{ ...axisProps.tick, fontSize: 16 }}
              tickFormatter={(value) => MOOD_EMOJI[value] || ''}
            />
            <Tooltip cursor={{ strokeDasharray: '3 3' }} {...tooltipProps} />
            <Scatter data={points} fill="var(--chart-series)" />
          </ScatterChart>
        </ResponsiveContainer>
      )}
    </div>
  )
}

export default HabitCorrelations