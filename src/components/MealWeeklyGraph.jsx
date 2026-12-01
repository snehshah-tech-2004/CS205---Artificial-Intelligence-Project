import { useMemo } from 'react'
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ReferenceLine, ResponsiveContainer } from 'recharts'
import { useHealthData } from '../context/HealthDataContext'
import { useLanguage } from '../i18n/LanguageContext'

function MealWeeklyGraph() {
  const { mealEntries, calorieGoal } = useHealthData()
  const { t, locale } = useLanguage()

  const weeklyData = useMemo(() => {
    const days = []
    const today = new Date()

    for (let i = 6; i >= 0; i--) {
      const date = new Date(today)
      date.setDate(date.getDate() - i)
      const dateStr = date.toLocaleDateString('en-US', { month: 'numeric', day: 'numeric', year: 'numeric' })
      const dayName = date.toLocaleDateString(locale, { weekday: 'short' })

      const total = mealEntries
        .filter(entry => entry.date === dateStr)
        .reduce((sum, entry) => sum + entry.calories, 0)

      days.push({ day: dayName, calories: total })
    }

    return days
  }, [mealEntries, locale])

  return (
    <div className="bg-white dark:bg-gray-800 rounded-lg shadow-lg p-4 sm:p-6">
      <h3 className="text-xl font-semibold text-gray-800 dark:text-gray-100 mb-4">{t('weekly.meal.title')}</h3>
      <ResponsiveContainer width="100%" height={300}>
        <BarChart data={weeklyData}>
          <CartesianGrid strokeDasharray="3 3" stroke="var(--chart-grid)" />
          <XAxis dataKey="day" stroke="var(--chart-axis)" tick={{ fill: 'var(--chart-axis)', fontSize: 12 }} />
          <YAxis domain={[0, 'auto']} stroke="var(--chart-axis)" tick={{ fill: 'var(--chart-axis)', fontSize: 12 }} width={44} />
          <Tooltip
            contentStyle={{
              backgroundColor: 'var(--chart-tooltip-bg)',
              border: '1px solid var(--chart-tooltip-border)',
              borderRadius: '0.5rem',
              color: 'var(--chart-tooltip-text)',
            }}
            labelStyle={{ color: 'var(--chart-tooltip-text)' }}
            itemStyle={{ color: 'var(--chart-tooltip-text)' }}
          />
          <ReferenceLine y={calorieGoal} stroke="var(--chart-axis)" strokeDasharray="4 4" label={{ value: t('weekly.goal'), fill: 'var(--chart-axis)', fontSize: 12 }} />
          <Bar dataKey="calories" fill="var(--chart-series)" name={t('weekly.meal.series')} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  )
}

export default MealWeeklyGraph