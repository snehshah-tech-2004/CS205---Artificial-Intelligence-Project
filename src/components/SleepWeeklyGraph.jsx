import { useMemo } from 'react'
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { useHealthData } from '../context/HealthDataContext'
import { useLanguage } from '../i18n/LanguageContext'
import { axisProps, gridProps, tooltipProps } from '../utils/chartTheme'
import { ChartCard, gradientDefs } from './ChartCard'

function SleepWeeklyGraph() {
  const { sleepEntries } = useHealthData()
  const { t, locale } = useLanguage()

  const weeklyData = useMemo(() => {
    const days = []
    const today = new Date()

    for (let i = 6; i >= 0; i--) {
      const date = new Date(today)
      date.setDate(date.getDate() - i)
      const dateStr = date.toLocaleDateString('en-US', { month: 'numeric', day: 'numeric', year: 'numeric' })
      const dayName = date.toLocaleDateString(locale, { weekday: 'short' })

      const total = sleepEntries
        .filter((entry) => entry.date === dateStr)
        .reduce((sum, entry) => sum + entry.hours, 0)

      days.push({ day: dayName, hours: Number(total.toFixed(1)) })
    }

    return days
  }, [sleepEntries, locale])

  return (
    <ChartCard emoji="😴" title={t('weekly.sleep.title')}>
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={weeklyData} margin={{ top: 8, right: 12, left: 0, bottom: 0 }}>
          {gradientDefs('weeklySleepFill')}
          <CartesianGrid {...gridProps} />
          <XAxis dataKey="day" {...axisProps} />
          <YAxis domain={[0, 'auto']} width={36} {...axisProps} />
          <Tooltip {...tooltipProps} />
          <Bar
            dataKey="hours"
            name={t('weekly.sleep.series')}
            fill="url(#weeklySleepFill)"
            radius={[8, 8, 0, 0]}
            maxBarSize={36}
          />
        </BarChart>
      </ResponsiveContainer>
    </ChartCard>
  )
}

export default SleepWeeklyGraph