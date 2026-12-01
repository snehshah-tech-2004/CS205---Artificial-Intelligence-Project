import { useMemo } from 'react'
import { ScatterChart, Scatter, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts'
import { useHealthData } from '../context/HealthDataContext'
import { useLanguage } from '../i18n/LanguageContext'
import { dailyAverages } from '../utils/analytics'

const MIN_DAYS = 5

function average(list) {
  return list.reduce((sum, value) => sum + value, 0) / list.length
}

function SleepMoodCorrelation() {
  const { t } = useLanguage()
  const { moodEntries, sleepEntries } = useHealthData()

  const { points, r } = useMemo(() => {
    const mood = dailyAverages(moodEntries, 'mood')
    const sleep = dailyAverages(sleepEntries, 'hours')
    const points = Object.keys(sleep)
      .filter((key) => key in mood)
      .map((key) => ({ hours: Number(sleep[key].toFixed(1)), mood: Number(mood[key].toFixed(2)) }))

    if (points.length < 2) return { points, r: null }

    const mx = average(points.map((p) => p.hours))
    const my = average(points.map((p) => p.mood))
    let sxy = 0
    let sxx = 0
    let syy = 0
    points.forEach((p) => {
      sxy += (p.hours - mx) * (p.mood - my)
      sxx += (p.hours - mx) ** 2
      syy += (p.mood - my) ** 2
    })
    const r = sxx === 0 || syy === 0 ? null : sxy / Math.sqrt(sxx * syy)
    return { points, r }
  }, [moodEntries, sleepEntries])

  const longSleep = points.filter((p) => p.hours >= 7).map((p) => p.mood)
  const shortSleep = points.filter((p) => p.hours < 7).map((p) => p.mood)

  let insight
  if (points.length < MIN_DAYS) {
    insight = t('corr.need', { min: MIN_DAYS, count: points.length })
  } else if (r === null) {
    insight = t('corr.flat')
  } else if (Math.abs(r) < 0.2) {
    insight = t('corr.none', { r: r.toFixed(2) })
  } else {
    const strength = Math.abs(r) < 0.4 ? 'weak' : Math.abs(r) < 0.6 ? 'moderate' : 'strong'
    const direction = r > 0 ? 'pos' : 'neg'
    insight = t(`corr.${direction}.${strength}`, { r: r.toFixed(2) })
  }

  return (
    <div className="bg-white dark:bg-gray-800 rounded-lg shadow-lg p-4 sm:p-6">
      <h2 className="text-2xl font-semibold text-gray-800 dark:text-gray-100 mb-1">{t('corr.title')}</h2>
      <p className="text-sm text-gray-600 dark:text-gray-300 mb-4">{t('corr.intro')}</p>

      <p className="mb-2 p-3 rounded-lg bg-indigo-50 text-indigo-800 dark:bg-indigo-950/50 dark:text-indigo-200">
        {insight}
      </p>
      {points.length >= MIN_DAYS && longSleep.length > 0 && shortSleep.length > 0 && (
        <p className="mb-2 text-sm text-gray-700 dark:text-gray-200">
          {t('corr.compare', {
            long: average(longSleep).toFixed(1),
            short: average(shortSleep).toFixed(1),
          })}
        </p>
      )}
      <p className="mb-4 text-xs text-gray-500 dark:text-gray-400">{t('corr.disclaimer')}</p>

      {points.length === 0 ? (
        <p className="text-gray-500 dark:text-gray-400 text-center py-8">{t('corr.empty')}</p>
      ) : (
        <ResponsiveContainer width="100%" height={300}>
          <ScatterChart margin={{ top: 10, right: 16, bottom: 20, left: 0 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="var(--chart-grid)" />
            <XAxis
              type="number"
              dataKey="hours"
              name={t('corr.sleepName')}
              unit={t('corr.unit')}
              domain={[0, 'auto']}
              stroke="var(--chart-axis)"
              tick={{ fill: 'var(--chart-axis)', fontSize: 12 }}
              label={{ value: t('corr.hoursAxis'), position: 'bottom', fill: 'var(--chart-axis)', fontSize: 12 }}
            />
            <YAxis
              type="number"
              dataKey="mood"
              name={t('corr.moodName')}
              domain={[1, 5]}
              ticks={[1, 2, 3, 4, 5]}
              stroke="var(--chart-axis)"
              tick={{ fill: 'var(--chart-axis)', fontSize: 12 }}
              width={32}
            />
            <Tooltip
              cursor={{ strokeDasharray: '3 3' }}
              contentStyle={{
                backgroundColor: 'var(--chart-tooltip-bg)',
                border: '1px solid var(--chart-tooltip-border)',
                borderRadius: '0.5rem',
                color: 'var(--chart-tooltip-text)',
              }}
              labelStyle={{ color: 'var(--chart-tooltip-text)' }}
              itemStyle={{ color: 'var(--chart-tooltip-text)' }}
            />
            <Scatter data={points} fill="var(--chart-series)" />
          </ScatterChart>
        </ResponsiveContainer>
      )}
    </div>
  )
}

export default SleepMoodCorrelation