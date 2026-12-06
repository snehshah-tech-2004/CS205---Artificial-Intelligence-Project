import { useState } from 'react'
import { CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { useHealthData } from '../context/HealthDataContext'
import { runBacktest } from '../utils/evalLab'
import { MOOD_EMOJI } from '../utils/moods'
import { axisProps, gridProps, tooltipProps } from '../utils/chartTheme'
import { CardHeader, EmptyState } from './Ui'

const FEATURE_NAMES = {
  prevMood: "Yesterday's mood",
  sleep: 'Sleep hours',
  exercise: 'Exercise minutes',
  water: 'Water vs goal',
  calories: 'Calories vs goal',
  weekend: 'Weekend',
}

const BASELINES = [
  { id: 'model', label: 'Our model', note: 'ridge regression, trained on the past only' },
  { id: 'persistence', label: 'Predict yesterday', note: "tomorrow = today's mood" },
  { id: 'rolling7', label: '7-day average', note: 'mean of the last 7 days' },
  { id: 'mean', label: 'Overall average', note: 'mean of everything so far' },
]

function EvalLab() {
  const health = useHealthData()
  const [status, setStatus] = useState('idle')
  const [result, setResult] = useState(null)

  const run = () => {
    setStatus('running')
    // Let the "running" state paint before the (CPU-heavy) backtest starts.
    setTimeout(() => {
      try {
        setResult(runBacktest(health))
        setStatus('done')
      } catch (error) {
        console.error('Backtest failed:', error)
        setStatus('error')
      }
    }, 40)
  }

  const header = (
    <CardHeader
      emoji="🧪"
      title="Model evaluation lab"
      subtitle="Does the mood forecast actually beat simple guesses? Tested the way it would be used: train on the past, predict the next day."
    />
  )

  const maxMae = result?.ok ? Math.max(...BASELINES.map((item) => result.mae[item.id])) : 1
  const maxImportance = result?.ok ? Math.max(0.01, ...result.importance.map((item) => Math.abs(item.increase))) : 1

  return (
    <div className="card">
      {header}

      <button type="button" onClick={run} disabled={status === 'running'} className="btn-primary">
        {status === 'running' ? 'Running backtest…' : result ? 'Run again' : 'Run walk-forward backtest'}
      </button>

      {status === 'error' && (
        <p role="alert" className="mt-4 text-sm text-amber-700 dark:text-amber-300">
          The backtest could not finish. Try again.
        </p>
      )}

      {status === 'done' && result && !result.ok && (
        <div className="mt-4">
          <EmptyState
            emoji="🌱"
            text={`Needs about ${result.need} days with consecutive mood entries (you have ${result.have}). Judge mode in Settings can fill the app with demo data.`}
          />
        </div>
      )}

      {status === 'done' && result?.ok && (
        <div className="mt-5">
          <p
            className={`mb-5 rounded-2xl px-4 py-3 text-sm font-semibold ${
              result.improvement >= 0.05
                ? 'bg-emerald-50 text-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-300'
                : result.improvement > 0
                  ? 'bg-amber-50 text-amber-800 dark:bg-amber-950/40 dark:text-amber-300'
                  : 'bg-gray-100 text-gray-700 dark:bg-white/10 dark:text-gray-200'
            }`}
          >
            {result.improvement >= 0.05
              ? `The model beats the best naive baseline by ${Math.round(result.improvement * 100)}%.`
              : result.improvement > 0
                ? `The model is only ${Math.round(result.improvement * 100)}% better than the best naive baseline. Treat forecasts as a rough guide.`
                : 'The model does not beat the best naive baseline on your data yet, so use its forecasts with caution.'}{' '}
            <span className="font-normal">
              ({result.steps} predicted days out of {result.days}; the model only ever saw earlier days.)
            </span>
          </p>

          <p className="field-label">Average error (lower is better)</p>
          <ul className="mb-6 space-y-3">
            {BASELINES.map((item) => (
              <li key={item.id}>
                <div className="mb-1 flex items-center justify-between gap-3">
                  <span className="min-w-0 text-sm font-semibold text-gray-900 dark:text-gray-100">
                    {item.label}
                    <span className="ml-2 text-xs font-normal text-gray-500 dark:text-gray-400">{item.note}</span>
                  </span>
                  <span className="shrink-0 text-sm font-extrabold tabular-nums text-gray-900 dark:text-white">
                    {result.mae[item.id].toFixed(2)}
                  </span>
                </div>
                <div className="h-2.5 rounded-full bg-gray-100 dark:bg-white/10">
                  <div
                    className={`h-full rounded-full ${item.id === 'model' ? 'bg-indigo-600' : 'bg-gray-400 dark:bg-gray-500'}`}
                    style={{ width: `${(result.mae[item.id] / maxMae) * 100}%` }}
                  />
                </div>
              </li>
            ))}
          </ul>

          <div className="mb-6 grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div className="rounded-2xl bg-gray-50 p-4 dark:bg-white/5">
              <p className="text-xs font-semibold text-gray-500 dark:text-gray-400">Typical miss (RMSE)</p>
              <p className="text-xl font-extrabold text-gray-900 dark:text-white">{result.rmse.toFixed(2)} pts</p>
            </div>
            <div className="rounded-2xl bg-gray-50 p-4 dark:bg-white/5">
              <p className="text-xs font-semibold text-gray-500 dark:text-gray-400">80% interval coverage</p>
              <p className="text-xl font-extrabold text-gray-900 dark:text-white">
                {result.coverage === null ? '—' : `${Math.round(result.coverage * 100)}%`}
              </p>
              <p className="text-[11px] text-gray-500 dark:text-gray-400">
                aim: 80%{result.counted ? ` · ${result.counted} days` : ''}
              </p>
            </div>
            <div className="rounded-2xl bg-gray-50 p-4 dark:bg-white/5">
              <p className="text-xs font-semibold text-gray-500 dark:text-gray-400">Refit schedule</p>
              <p className="text-xl font-extrabold text-gray-900 dark:text-white">
                every {result.refitEvery} day{result.refitEvery > 1 ? 's' : ''}
              </p>
            </div>
          </div>

          <p className="field-label">Calibration: when it predicts low, mid or high, what really happens?</p>
          <div className="mb-6 grid grid-cols-3 gap-2">
            {result.calibration.map((group, index) => (
              <div key={index} className="min-w-0 rounded-2xl bg-gray-50 p-3 text-center dark:bg-white/5">
                <p className="text-[11px] font-semibold text-gray-500 dark:text-gray-400">
                  {['Lowest', 'Middle', 'Highest'][index]} third
                </p>
                <p className="text-sm font-bold text-gray-900 dark:text-white">
                  predicted {group.predicted.toFixed(1)}
                </p>
                <p className="text-sm font-bold text-indigo-600 dark:text-indigo-300">actual {group.actual.toFixed(1)}</p>
                <p className="text-[11px] text-gray-500 dark:text-gray-400">{group.n} days</p>
              </div>
            ))}
          </div>

          {result.importance.length > 0 && (
            <>
              <p className="field-label">What the model relies on (permutation importance)</p>
              <ul className="mb-2 space-y-3">
                {result.importance.map((item) => (
                  <li key={item.name}>
                    <div className="mb-1 flex items-center justify-between gap-3">
                      <span className="text-sm font-semibold text-gray-900 dark:text-gray-100">{FEATURE_NAMES[item.name]}</span>
                      <span className="shrink-0 text-xs font-bold tabular-nums text-gray-600 dark:text-gray-300">
                        {item.increase >= 0 ? '+' : ''}
                        {item.increase.toFixed(3)} error if scrambled
                      </span>
                    </div>
                    <div className="h-2.5 rounded-full bg-gray-100 dark:bg-white/10">
                      <div
                        className="h-full rounded-full bg-indigo-500"
                        style={{ width: `${(Math.max(0, item.increase) / maxImportance) * 100}%` }}
                      />
                    </div>
                  </li>
                ))}
              </ul>
              <p className="mb-6 text-xs text-gray-500 dark:text-gray-400">
                Measured on a held-out {result.holdout} days. Scrambling an input that matters makes predictions worse.
              </p>
            </>
          )}

          <p className="field-label">Backtest: actual vs predicted with 80% band</p>
          <div className="mb-4 h-64">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={result.series} margin={{ top: 8, right: 12, left: 0, bottom: 0 }}>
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
                <Line type="monotone" dataKey="hi" name="Upper 80%" stroke="#94a3b8" strokeDasharray="2 4" dot={false} connectNulls />
                <Line type="monotone" dataKey="lo" name="Lower 80%" stroke="#94a3b8" strokeDasharray="2 4" dot={false} connectNulls />
                <Line type="monotone" dataKey="actual" name="Actual" stroke="var(--chart-series)" strokeWidth={3} dot={{ r: 3 }} />
                <Line type="monotone" dataKey="predicted" name="Predicted" stroke="#f59e0b" strokeWidth={2.5} strokeDasharray="5 4" dot={false} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}

      <p className="mt-4 text-xs text-gray-500 dark:text-gray-400">
        Runs entirely on your device. A model that only beats the baselines by a hair is reported as exactly that.
      </p>
    </div>
  )
}

export default EvalLab