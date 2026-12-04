import { useMemo } from 'react'
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { useHealthData } from '../context/HealthDataContext'
import { useLanguage } from '../i18n/LanguageContext'
import { MOOD_EMOJI } from '../utils/moods'
import { axisProps, gridProps, tooltipProps } from '../utils/chartTheme'
import { ChartCard, gradientDefs } from './ChartCard'

function WeeklyGraph() {
  const { moodEntries } = useHealthData()
  const { t, locale } = useLanguage()

  const weeklyData = useMemo(() => {
    const days = []
    const today = new Date()

    for (let i = 6; i >= 0; i--) {
      const date = new Date(today)
      date.setDate(date.getDate() - i)
      const dateStr = date.toLocaleDateString('en-US', { month: 'numeric', day: 'numeric', year: 'numeric' })
      const dayName = date.toLocaleDateString(locale, { weekday: 'short' })

      const dayMoods = moodEntries.filter((entry) => entry.date === dateStr)
      const avgMood =
        dayMoods.length === 0
          ? 0
          : dayMoods.reduce((sum, entry) => sum + entry.mood, 0) / dayMoods.length

      days.push({
        day: dayName,
        averageMood: Number(avgMood.toFixed(2)),
      })
    }

    return days
  }, [moodEntries, locale])

  return (
    <ChartCard emoji="📊" title={t('weekly.mood.title')}>
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={weeklyData} margin={{ top: 8, right: 12, left: 0, bottom: 0 }}>
          {gradientDefs('weeklyMoodFill')}
          <CartesianGrid {...gridProps} />
          <XAxis dataKey="day" {...axisProps} />
          <YAxis
            domain={[0, 5]}
            ticks={[1, 2, 3, 4, 5]}
            width={36}
            {...axisProps}
            tick={{ ...axisProps.tick, fontSize: 16 }}
            tickFormatter={(value) => MOOD_EMOJI[value] || ''}
          />
          <Tooltip {...tooltipProps} />
          <Bar
            dataKey="averageMood"
            name={t('weekly.mood.series')}
            fill="url(#weeklyMoodFill)"
            radius={[8, 8, 0, 0]}
            maxBarSize={36}
          />
        </BarChart>
      </ResponsiveContainer>
    </ChartCard>
  )
}

export default WeeklyGraph