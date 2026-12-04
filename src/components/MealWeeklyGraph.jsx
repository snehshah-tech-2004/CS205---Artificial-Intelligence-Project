import { useMemo } from 'react'
import { Bar, BarChart, CartesianGrid, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { useHealthData } from '../context/HealthDataContext'
import { useLanguage } from '../i18n/LanguageContext'
import { axisProps, gridProps, tooltipProps } from '../utils/chartTheme'
import { ChartCard, gradientDefs } from './ChartCard'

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
        .filter((entry) => entry.date === dateStr)
        .reduce((sum, entry) => sum + entry.calories, 0)

      days.push({ day: dayName, calories: total })
    }

    return days
  }, [mealEntries, locale])

  return (
    <ChartCard emoji="🍽️" title={t('weekly.meal.title')}>
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={weeklyData} margin={{ top: 8, right: 12, left: 0, bottom: 0 }}>
          {gradientDefs('weeklyMealFill')}
          <CartesianGrid {...gridProps} />
          <XAxis dataKey="day" {...axisProps} />
          <YAxis domain={[0, 'auto']} width={44} {...axisProps} />
          <Tooltip {...tooltipProps} />
          <ReferenceLine
            y={calorieGoal}
            stroke="var(--chart-axis)"
            strokeDasharray="4 4"
            label={{ value: t('weekly.goal'), fill: 'var(--chart-axis)', fontSize: 12, position: 'insideTopRight' }}
          />
          <Bar
            dataKey="calories"
            name={t('weekly.meal.series')}
            fill="url(#weeklyMealFill)"
            radius={[8, 8, 0, 0]}
            maxBarSize={36}
          />
        </BarChart>
      </ResponsiveContainer>
    </ChartCard>
  )
}

export default MealWeeklyGraph