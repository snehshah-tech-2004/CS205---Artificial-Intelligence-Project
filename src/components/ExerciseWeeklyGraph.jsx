import { useMemo } from 'react'
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { useHealthData } from '../context/HealthDataContext'
import { useLanguage } from '../i18n/LanguageContext'
import { axisProps, gridProps, tooltipProps } from '../utils/chartTheme'
import { ChartCard, gradientDefs } from './ChartCard'

function ExerciseWeeklyGraph() {
  const { exerciseEntries } = useHealthData()
  const { t, locale } = useLanguage()

  const weeklyData = useMemo(() => {
    const days = []
    const today = new Date()

    for (let i = 6; i >= 0; i--) {
      const date = new Date(today)
      date.setDate(date.getDate() - i)
      const dateStr = date.toLocaleDateString('en-US', { month: 'numeric', day: 'numeric', year: 'numeric' })
      const dayName = date.toLocaleDateString(locale, { weekday: 'short' })

      const dayEntries = exerciseEntries.filter((entry) => entry.date === dateStr)

      days.push({
        day: dayName,
        minutes: dayEntries.reduce((sum, entry) => sum + entry.duration, 0),
        calories: dayEntries.reduce((sum, entry) => sum + entry.calories, 0),
      })
    }

    return days
  }, [exerciseEntries, locale])

  return (
    <ChartCard emoji="🏃" title={t('weekly.exercise.title')}>
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={weeklyData} margin={{ top: 8, right: 12, left: 0, bottom: 0 }}>
          {gradientDefs('weeklyExerciseFill')}
          <CartesianGrid {...gridProps} />
          <XAxis dataKey="day" {...axisProps} />
          <YAxis domain={[0, 'auto']} width={40} {...axisProps} />
          <Tooltip {...tooltipProps} />
          <Bar
            dataKey="minutes"
            name={t('weekly.exercise.series')}
            fill="url(#weeklyExerciseFill)"
            radius={[8, 8, 0, 0]}
            maxBarSize={36}
          />
        </BarChart>
      </ResponsiveContainer>
    </ChartCard>
  )
}

export default ExerciseWeeklyGraph