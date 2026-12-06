import { useMemo, useState } from 'react'
import { useHealthData } from '../context/HealthDataContext'
import { toKey } from '../utils/analytics'
import {
  DAYS, FACTORS, analyze, createExperiment, factorById, loadExperiments, nextInstruction,
  progressOf, saveExperiments, verdict,
} from '../utils/experiments'
import { CardHeader } from './Ui'

const signed = (value, digits = 2) => `${value > 0 ? '+' : ''}${value.toFixed(digits)}`

function ResultRow({ title, hint, result }) {
  return (
    <div className="rounded-2xl bg-gray-50 p-3 dark:bg-white/5">
      <p className="text-sm font-bold text-gray-900 dark:text-white">{title}</p>
      <p className="text-[11px] text-gray-500 dark:text-gray-400">{hint}</p>
      {result.ready ? (
        <p className="mt-2 break-words text-sm text-gray-800 dark:text-gray-100">
          Mood difference <strong>{signed(result.diff)}</strong> (95% CI {signed(result.ci[0])} to {signed(result.ci[1])}),
          permutation p = {result.p.toFixed(3)}, {result.n1} vs {result.n2} days
          {result.d !== null ? `, effect size d = ${result.d.toFixed(2)}` : ''}.
        </p>
      ) : (
        <p className="mt-2 text-sm text-gray-600 dark:text-gray-300">
          Not enough days yet ({result.n1} vs {result.n2}; each group needs 4).
        </p>
      )}
    </div>
  )
}

function Results({ exp, health }) {
  const result = useMemo(
    () => analyze(exp, health),
    [exp, health.moodEntries, health.sleepEntries, health.waterEntries, health.exerciseEntries, health.waterGoal]
  )

  return (
    <div className="mt-4 space-y-2">
      <p className="text-xs font-semibold text-gray-600 dark:text-gray-300">
        {result.days} usable day{result.days === 1 ? '' : 's'}
        {result.adherence !== null ? ` · you followed the plan on ${Math.round(result.adherence * 100)}% of them` : ''}
      </p>
      <ResultRow
        title="Randomized comparison"
        hint="Days grouped by what the coin flip asked for. This is the fair test."
        result={result.itt}
      />
      <ResultRow
        title="What actually happened"
        hint="Days grouped by what you really did. Informative, but not randomized."
        result={result.pp}
      />
      <p className="rounded-2xl bg-indigo-50 px-4 py-3 text-sm font-medium text-indigo-900 dark:bg-indigo-950/50 dark:text-indigo-200">
        {verdict(result.itt)}
      </p>
      <p className="text-xs text-gray-500 dark:text-gray-400">
        One person over {DAYS} days is a small sample and other things change too, so read this as a hint about you, not
        proof of cause.
      </p>
    </div>
  )
}

function ExperimentsCard() {
  const health = useHealthData()
  const todayKey = toKey(new Date())
  const [list, setList] = useState(loadExperiments)

  const update = (next) => {
    setList(next)
    saveExperiments(next)
  }

  const active = list.find((exp) => exp.status === 'running' && !progressOf(exp, todayKey).done)
  const past = list.filter((exp) => exp !== active)

  const start = (factorId) => update([...list.map((exp) => (exp.status === 'running' ? { ...exp, status: 'stopped' } : exp)), createExperiment(factorId, todayKey)])
  const stop = () => active && update(list.map((exp) => (exp.id === active.id ? { ...exp, status: 'stopped' } : exp)))
  const remove = (id) => {
    if (window.confirm('Delete this experiment?')) update(list.filter((exp) => exp.id !== id))
  }

  const activeFactor = active ? factorById(active.factor) : null
  const instruction = active ? nextInstruction(active, todayKey) : null
  const progress = active ? progressOf(active, todayKey) : null

  return (
    <div className="card">
      <CardHeader
        emoji="🔬"
        title="Experiments"
        subtitle="Test what actually works for you: 14 days, a coin flip decides the plan each day, and the result comes with honest error bars."
      />

      {!active && (
        <>
          <p className="field-label">Start a 14-day experiment</p>
          <div className="mb-2 grid grid-cols-1 gap-2 sm:grid-cols-3">
            {FACTORS.map((factor) => (
              <button
                key={factor.id}
                type="button"
                onClick={() => start(factor.id)}
                className="flex min-h-[64px] items-center gap-3 rounded-2xl border border-gray-200 bg-white p-3 text-left hover:bg-gray-50 dark:border-white/10 dark:bg-gray-800 dark:hover:bg-gray-700"
              >
                <span aria-hidden="true" className="text-2xl">{factor.emoji}</span>
                <span className="min-w-0 text-sm font-bold text-gray-900 dark:text-white">{factor.title}</span>
              </button>
            ))}
          </div>
          <p className="text-xs text-gray-500 dark:text-gray-400">
            Does it change your mood? Half the days are randomly "do it" days, half are "as usual" days. Keep logging mood
            every day.
          </p>
        </>
      )}

      {active && activeFactor && (
        <div>
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <p className="text-sm font-bold text-gray-900 dark:text-white">
              {activeFactor.emoji} {activeFactor.title}
            </p>
            <span className="text-xs font-semibold text-gray-600 dark:text-gray-300">
              Day {Math.max(1, progress.passed)} of {DAYS}
            </span>
          </div>

          {instruction ? (
            <div
              className={`mb-4 rounded-2xl p-4 ${
                instruction.treat
                  ? 'bg-emerald-50 text-emerald-900 dark:bg-emerald-950/40 dark:text-emerald-200'
                  : 'bg-gray-100 text-gray-800 dark:bg-white/10 dark:text-gray-100'
              }`}
            >
              <p className="text-xs font-bold uppercase tracking-wide opacity-70">
                {activeFactor.lag === 1 ? 'Tonight' : 'Today'}
              </p>
              <p className="text-base font-extrabold">{instruction.text}</p>
            </div>
          ) : (
            <p className="mb-4 rounded-2xl bg-gray-100 p-4 text-sm text-gray-700 dark:bg-white/10 dark:text-gray-200">
              No plan for {activeFactor.lag === 1 ? 'tonight' : 'today'}. The last days are just for logging.
            </p>
          )}

          <div className="mb-2 flex flex-wrap gap-1.5" aria-label="Experiment calendar">
            {active.dates.map((key, index) => {
              const past = key <= todayKey
              return (
                <span
                  key={key}
                  title={`${key}: ${active.assign[index] ? 'do it' : 'as usual'}`}
                  className={`flex h-7 w-7 items-center justify-center rounded-lg text-[10px] font-bold ${
                    active.assign[index] ? 'bg-emerald-500 text-white' : 'bg-gray-300 text-gray-800 dark:bg-gray-600 dark:text-gray-100'
                  } ${past ? '' : 'opacity-40'}`}
                >
                  {index + 1}
                </span>
              )
            })}
          </div>
          <p className="text-[11px] text-gray-500 dark:text-gray-400">Green = do it, grey = as usual. Faded days are still to come.</p>

          <Results exp={active} health={health} />

          <button type="button" onClick={stop} className="btn-ghost mt-4">
            Stop experiment
          </button>
        </div>
      )}

      {past.length > 0 && (
        <div className="mt-6">
          <p className="field-label">Past experiments</p>
          <div className="space-y-2">
            {past.map((exp) => {
              const factor = factorById(exp.factor)
              return (
                <details key={exp.id} className="rounded-2xl border border-black/5 bg-gray-50/70 p-3 dark:border-white/10 dark:bg-white/5">
                  <summary className="flex cursor-pointer list-none items-center justify-between gap-3 text-sm font-semibold text-gray-900 dark:text-white [&::-webkit-details-marker]:hidden">
                    <span>
                      {factor.emoji} {factor.title}
                      <span className="ml-2 text-xs font-normal text-gray-500 dark:text-gray-400">
                        {exp.dates[0]} to {exp.dates[exp.dates.length - 1]}
                      </span>
                    </span>
                    <span className="text-gray-400">▾</span>
                  </summary>
                  <Results exp={exp} health={health} />
                  <button type="button" onClick={() => remove(exp.id)} className="btn-ghost mt-3">
                    Delete
                  </button>
                </details>
              )
            })}
          </div>
        </div>
      )}

      <p className="mt-4 text-xs text-gray-500 dark:text-gray-400">
        All calculations run on your device. Method: random assignment, Welch 95% confidence interval and a permutation test.
      </p>
    </div>
  )
}

export default ExperimentsCard