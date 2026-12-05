import { useMemo, useState } from 'react'
import { CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { useHealthData } from '../context/HealthDataContext'
import { useLanguage } from '../i18n/LanguageContext'
import { dailyAverages, toKey } from '../utils/analytics'
import { FEATURES, MIN_ROWS, SCALE, predict, useMoodModel } from '../utils/moodModel'
import { MOOD_EMOJI, moodEmoji } from '../utils/moods'
import { axisProps, gridProps, tooltipProps } from '../utils/chartTheme'
import { CardHeader, EmptyState } from './Ui'

const VERDICT_STYLE = {
  reliable: 'bg-emerald-50 text-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-300',
  weak: 'bg-amber-50 text-amber-800 dark:bg-amber-950/40 dark:text-amber-300',
  none: 'bg-gray-100 text-gray-700 dark:bg-white/10 dark:text-gray-200',
}

function Slider({ label, value, min, max, step, onChange, display }) {
  return (
    <label className="block">
      <span className="mb-1 flex items-center justify-between text-sm font-semibold text-gray-800 dark:text-gray-100">
        <span>{label}</span>
        <span className="tabular-nums text-indigo-600 dark:text-indigo-300">{display}</span>
      </span>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        className="h-2 w-full cursor-pointer accent-indigo-600"
      />
    </label>
  )
}

function MoodForecast() {
  const { t } = useLanguage()
  const { moodEntries } = useHealthData()
  const bundle = useMoodModel()
  const [plan, setPlan] = useState(null)

  const rowsCount = useMemo(() => {
    const days = Object.keys(dailyAverages(moodEntries, 'mood')).length
    return days
  }, [moodEntries])

  if (!bundle) {
    return (
      <div className="card">
        <CardHeader emoji="🔮" title={t('fc.title')} subtitle={t('fc.subtitle')} />
        <EmptyState emoji="🌱" text={t('fc.empty', { min: MIN_ROWS, n: rowsCount })} />
      </div>
    )
  }

  const { model } = bundle
  const typical = {
    sleep: Math.round(model.mu[1] * 2) / 2,
    exercise: Math.round(model.mu[2] / 5) * 5,
    water: Math.round(model.mu[3] * 100),
    calories: Math.round(model.mu[4] * 100),
  }
  const current = plan || typical

  const byDay = dailyAverages(moodEntries, 'mood')
  const todayKey = toKey(new Date())
  const lastKey = Object.keys(byDay).filter((key) => !key.includes('NaN')).sort().pop()
  const prevMood = todayKey in byDay ? byDay[todayKey] : lastKey ? byDay[lastKey] : model.ym
  const tomorrowWeekday = new Date(Date.now() + 86400000).getDay()
  const weekend = tomorrowWeekday === 0 || tomorrowWeekday === 6 ? 1 : 0

  const toVector = (p) => [prevMood, p.sleep, p.exercise, p.water / 100, p.calories / 100, weekend]
  const forecast = predict(model, toVector(current))
  const baseline = predict(model, toVector(typical))
  const delta = forecast - baseline

  const effects = bundle.effects
    .map((item) => ({ ...item }))
    .sort((a, b) => Math.abs(b.effect) - Math.abs(a.effect))
  const maxEffect = Math.max(0.05, ...effects.map((item) => Math.abs(item.effect)))

  const chartData = bundle.rows.slice(-30).map((row, index, list) => ({
    label: row.key.slice(5).replace('-', '/'),
    actual: Number(row.y.toFixed(2)),
    predicted: Number(bundle.preds[bundle.rows.length - list.length + index].toFixed(2)),
  }))

  const fmt = (value) => `${value > 0 ? '+' : ''}${value.toFixed(2)}`

  return (
    <div className="card">
      <CardHeader emoji="🔮" title={t('fc.title')} subtitle={t('fc.subtitle')} />

      <div className="mb-5 grid grid-cols-1 gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)]">
        <div className="rounded-3xl bg-gradient-to-br from-indigo-500 via-indigo-600 to-indigo-800 p-5 text-white">
          <p className="text-xs font-bold uppercase tracking-wide text-white/75">{t('fc.tomorrow')}</p>
          <div className="mt-2 flex items-center gap-4">
            <span aria-hidden="true" className="text-6xl">{moodEmoji(forecast)}</span>
            <div>
              <p className="text-4xl font-extrabold tabular-nums">{forecast.toFixed(1)} <span className="text-lg font-bold text-white/70">/ 5</span></p>
              <p className="text-xs text-white/80">{t('fc.range', { mae: bundle.mae.toFixed(2) })}</p>
            </div>
          </div>
          <p className="mt-3 rounded-xl bg-white/15 px-3 py-2 text-sm font-semibold">
            {Math.abs(delta) < 0.03 ? t('fc.same') : t('fc.vsTypical', { delta: fmt(delta) })}
          </p>
          <span className={`mt-3 inline-block rounded-full px-3 py-1 text-xs font-bold ${VERDICT_STYLE[bundle.verdict]}`}>
            {t(`fc.verdict.${bundle.verdict}`)}
          </span>
        </div>

        <div>
          <p className="field-label">{t('fc.whatif')}</p>
          <div className="space-y-4">
            <Slider
              label={`😴 ${t('fc.sleep')}`}
              value={current.sleep}
              min={3}
              max={12}
              step={0.5}
              display={`${current.sleep} ${t('unit.h')}`}
              onChange={(value) => setPlan({ ...current, sleep: value })}
            />
            <Slider
              label={`🏃 ${t('fc.exercise')}`}
              value={current.exercise}
              min={0}
              max={120}
              step={5}
              display={`${current.exercise} ${t('unit.min')}`}
              onChange={(value) => setPlan({ ...current, exercise: value })}
            />
            <Slider
              label={`💧 ${t('fc.water')}`}
              value={current.water}
              min={0}
              max={150}
              step={5}
              display={`${current.water}%`}
              onChange={(value) => setPlan({ ...current, water: value })}
            />
            <Slider
              label={`🍽️ ${t('fc.calories')}`}
              value={current.calories}
              min={40}
              max={150}
              step={5}
              display={`${current.calories}%`}
              onChange={(value) => setPlan({ ...current, calories: value })}
            />
          </div>
        </div>
      </div>

      <p className="field-label">{t('fc.drivers')}</p>
      <ul className="mb-6 space-y-3">
        {effects.map((item) => {
          const positive = item.effect >= 0
          return (
            <li key={item.name}>
              <div className="mb-1 flex items-center justify-between gap-3">
                <span className="min-w-0 text-sm font-semibold text-gray-900 dark:text-gray-100">
                  {t(`fc.f.${item.name}`)}
                  <span className="ml-2 text-xs font-normal text-gray-500 dark:text-gray-400">{t(`fc.u.${item.name}`)}</span>
                </span>
                <span
                  className={`shrink-0 text-sm font-extrabold tabular-nums ${
                    positive ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-600 dark:text-rose-400'
                  }`}
                >
                  {fmt(item.effect)}
                </span>
              </div>
              <div className="relative h-2.5 rounded-full bg-gray-100 dark:bg-white/10">
                <span className="absolute left-1/2 top-0 h-full w-px bg-gray-300 dark:bg-white/25" />
                <span
                  className={`absolute top-0 h-full rounded-full ${positive ? 'left-1/2 bg-emerald-500' : 'right-1/2 bg-rose-500'}`}
                  style={{ width: `${(Math.abs(item.effect) / maxEffect) * 50}%` }}
                />
              </div>
            </li>
          )
        })}
      </ul>

      <p className="field-label">{t('fc.chart')}</p>
      <div className="mb-6 h-60">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={chartData} margin={{ top: 8, right: 12, left: 0, bottom: 0 }}>
            <CartesianGrid {...gridProps} />
            <XAxis dataKey="label" {...axisProps} />
            <YAxis
              domain={[1, 5]}
              ticks={[1, 2, 3, 4, 5]}
              width={36}
              {...axisProps}
              tick={{ ...axisProps.tick, fontSize: 16 }}
              tickFormatter={(value) => MOOD_EMOJI[value] || ''}
            />
            <Tooltip {...tooltipProps} />
            <Line type="monotone" dataKey="actual" name={t('fc.actual')} stroke="var(--chart-series)" strokeWidth={3} dot={{ r: 3 }} />
            <Line type="monotone" dataKey="predicted" name={t('fc.predicted')} stroke="#f59e0b" strokeWidth={2.5} strokeDasharray="5 4" dot={false} />
          </LineChart>
        </ResponsiveContainer>
      </div>

      <details className="group rounded-2xl border border-black/5 bg-gray-50/70 p-4 dark:border-white/10 dark:bg-white/5">
        <summary className="flex min-h-[28px] cursor-pointer list-none items-center justify-between text-sm font-bold text-gray-900 dark:text-white [&::-webkit-details-marker]:hidden">
          🧾 {t('fc.model')}
          <span className="text-gray-400 transition-transform group-open:rotate-180">▾</span>
        </summary>
        <dl className="mt-3 grid grid-cols-1 gap-2 text-sm sm:grid-cols-2">
          {[
            [t('fc.algo'), t('fc.algoValue')],
            [t('fc.samples'), String(bundle.n)],
            [t('fc.lambda'), String(bundle.lambda)],
            [t('fc.error'), bundle.mae.toFixed(3)],
            [t('fc.baseline'), bundle.baseMae.toFixed(3)],
            [
              '✓',
              bundle.improvement > 0
                ? t('fc.better', { pct: Math.round(bundle.improvement * 100) })
                : t('fc.worse'),
            ],
          ].map(([label, value]) => (
            <div key={label} className="rounded-xl bg-white p-3 dark:bg-gray-800">
              <dt className="text-xs font-semibold text-gray-500 dark:text-gray-400">{label}</dt>
              <dd className="mt-0.5 break-words font-bold text-gray-900 dark:text-white">{value}</dd>
            </div>
          ))}
        </dl>
        <p className="mt-3 text-xs text-gray-600 dark:text-gray-300">{t(`fc.verdictText.${bundle.verdict}`)}</p>
        <p className="mt-2 text-xs text-gray-500 dark:text-gray-400">
          {FEATURES.map((name) => `${t(`fc.f.${name}`)} (×${SCALE[name]})`).join(' · ')}
        </p>
      </details>

      <p className="mt-4 text-xs text-gray-500 dark:text-gray-400">{t('fc.privacy')}</p>
      <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">{t('fc.note')}</p>
    </div>
  )
}

export default MoodForecast