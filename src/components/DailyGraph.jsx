import { useMemo } from 'react'
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { useHealthData } from '../context/HealthDataContext'
import { useLanguage } from '../i18n/LanguageContext'
import { getTodayFormatted } from '../utils/helpers'
import { MOOD_EMOJI } from '../utils/moods'
import { axisProps, gridProps, tooltipProps } from '../utils/chartTheme'
import { ChartCard, Gradient } from './ChartCard'
import { EmptyState } from './Ui'

function DailyGraph() {
  const { moodEntries } = useHealthData()
  const { t, locale } = useLanguage()

  const dailyData = useMemo(() => {
    const todayStr = getTodayFormatted()

    const todayMoods = moodEntries
      .filter((entry) => entry.date === todayStr)
      .map((entry) => ({
        time: entry.time,
        mood: entry.mood,
      }))

    if (todayMoods.length === 0) {
      return []
    }

    const parseTime = (timeStr) => {
      const [time, period] = timeStr.split(' ')
      const [hours, minutes] = time.split(':')
      let hour = parseInt(hours, 10)
      if (period === 'PM' && hour !== 12) hour += 12
      if (period === 'AM' && hour === 12) hour = 0
      return hour * 60 + parseInt(minutes || 0, 10)
    }

    return [...todayMoods].sort((a, b) => parseTime(a.time) - parseTime(b.time))
  }, [moodEntries])

  const dateText = new Date().toLocaleDateString(locale, { weekday: 'long', month: 'long', day: 'numeric' })

  return (
    <ChartCard emoji="📅" title={t('daily.title')} subtitle={dateText}>
      {dailyData.length === 0 ? (
        <EmptyState emoji="🫥" text={t('daily.empty')} />
      ) : (
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={dailyData} margin={{ top: 8, right: 12, left: 0, bottom: 0 }}>
            <Gradient id="dailyFill" from={0.35} to={0.02} />
            <CartesianGrid {...gridProps} />
            <XAxis dataKey="time" {...axisProps} />
            <YAxis
              domain={[1, 5]}
              ticks={[1, 2, 3, 4, 5]}
              width={36}
              {...axisProps}
              tick={{ ...axisProps.tick, fontSize: 16 }}
              tickFormatter={(value) => MOOD_EMOJI[value] || ''}
            />
            <Tooltip {...tooltipProps} />
            <Area
              type="monotone"
              dataKey="mood"
              name={t('daily.series')}
              stroke="var(--chart-series)"
              strokeWidth={3}
              fill="url(#dailyFill)"
              dot={{ r: 4, strokeWidth: 2, fill: 'var(--chart-tooltip-bg)' }}
              activeDot={{ r: 6 }}
            />
          </AreaChart>
        </ResponsiveContainer>
      )}
    </ChartCard>
  )
}

export default DailyGraph