import { useEffect, useRef, useState } from 'react'
import { useHealthData } from '../context/HealthDataContext'
import { useLanguage } from '../i18n/LanguageContext'
import { callApi } from '../utils/api'
import { forecastFor, typicalPlan } from '../utils/forecastTools'
import { setGoalTargets, useGoalTargets } from '../utils/goals'
import { getTodayFormatted } from '../utils/helpers'
import { buildSummary } from '../utils/healthSummary'
import { MIN_ROWS, useMoodModel } from '../utils/moodModel'
import { useLocalOnly } from '../utils/privacy'
import { useDailyGoals } from '../utils/useDailyGoals'
import { useToast } from './Toast'
import { CardHeader } from './Ui'

const MAX_STEPS = 5
const CHIPS = [
  'Help me sleep better this week',
  'Plan tomorrow to give my mood the best chance',
  'Why was my mood low recently?',
]
const ERRORS = {
  signin: 'Please sign in to use the coach.',
  limit: 'You are asking quickly. Try again in a minute.',
  local: 'Local-only mode is on, so the coach is switched off. Turn it off in Settings to use it.',
  generic: 'The coach could not answer just now. Please try again.',
}
const FEATURE_UNITS = {
  prevMood: 'per mood point yesterday',
  sleep: 'per hour of sleep',
  exercise: 'per 30 min of exercise',
  water: 'per +25% of water goal',
  calories: 'per +25% of calorie goal',
  weekend: 'weekend vs weekday',
}
const GOAL_LABELS = {
  water: (v) => `Daily water goal: ${v} ml`,
  calories: (v) => `Daily calorie goal: ${v} kcal`,
  sleep: (v) => `Sleep goal: ${v} h`,
  exercise: (v) => `Exercise goal: ${v} min`,
}

const clamp = (value, min, max) => Math.min(max, Math.max(min, value))
const round = (value, digits = 2) => Number(Number(value).toFixed(digits))

function AgentCoach() {
  const { language } = useLanguage()
  const toast = useToast()
  const health = useHealthData()
  const { moodEntries, waterGoal, calorieGoal, setWaterGoal, setCalorieGoal, addWaterEntry } = health
  const bundle = useMoodModel()
  const targets = useGoalTargets()
  const daily = useDailyGoals()
  const localOnly = useLocalOnly()

  const [input, setInput] = useState('')
  const [trace, setTrace] = useState([])
  const [proposals, setProposals] = useState([])
  const [loading, setLoading] = useState(false)
  const [errorText, setErrorText] = useState('')
  const historyRef = useRef([])
  const abortRef = useRef(null)
  const listRef = useRef(null)

  useEffect(() => () => abortRef.current?.abort(), [])
  useEffect(() => {
    const list = listRef.current
    if (list) list.scrollTop = list.scrollHeight
  }, [trace, loading])

  // ---------- tools: they run here, on the device ----------
  const runTool = (name, args) => {
    switch (name) {
      case 'get_overview': {
        const days = clamp(Math.round(Number(args.days) || 14), 7, 30)
        const summary = buildSummary(health, days)
        return { summary: summary ? summary.slice(0, 5000) : 'No data logged in this period.' }
      }
      case 'get_forecast': {
        if (!bundle) return { available: false, reason: `Needs about ${MIN_ROWS} days of consecutive mood entries.` }
        const { forecast, baseline, delta } = forecastFor(bundle, moodEntries)
        return {
          available: true,
          tomorrow_mood: round(forecast),
          typical_day_mood: round(baseline),
          reliability: bundle.verdict,
          avg_error: round(bundle.mae),
          top_effects: [...bundle.effects]
            .sort((a, b) => Math.abs(b.effect) - Math.abs(a.effect))
            .slice(0, 4)
            .map((item) => ({ factor: item.name, mood_change: round(item.effect), unit: FEATURE_UNITS[item.name] })),
          delta_vs_typical: round(delta),
        }
      }
      case 'what_if': {
        if (!bundle) return { available: false, reason: `Needs about ${MIN_ROWS} days of consecutive mood entries.` }
        const plan = {}
        if (Number.isFinite(Number(args.sleep_hours))) plan.sleep = clamp(Number(args.sleep_hours), 3, 12)
        if (Number.isFinite(Number(args.exercise_minutes))) plan.exercise = clamp(Number(args.exercise_minutes), 0, 120)
        if (Number.isFinite(Number(args.water_percent_of_goal))) plan.water = clamp(Number(args.water_percent_of_goal), 0, 150)
        if (Number.isFinite(Number(args.calorie_percent_of_goal))) plan.calories = clamp(Number(args.calorie_percent_of_goal), 40, 150)
        const { forecast, baseline, delta, typical, plan: used } = forecastFor(bundle, moodEntries, plan)
        return {
          available: true,
          predicted_mood: round(forecast),
          typical_day_mood: round(baseline),
          change: round(delta),
          assumed: {
            sleep_hours: used.sleep,
            exercise_minutes: used.exercise,
            water_percent_of_goal: used.water,
            calorie_percent_of_goal: used.calories,
          },
          typical: {
            sleep_hours: typical.sleep,
            exercise_minutes: typical.exercise,
            water_percent_of_goal: typical.water,
            calorie_percent_of_goal: typical.calories,
          },
        }
      }
      case 'get_goals':
        return {
          water_goal_ml: waterGoal,
          calorie_goal_kcal: calorieGoal,
          sleep_goal_hours: targets.sleep,
          exercise_goal_minutes: targets.exercise,
          today: { completed: daily.done, of: daily.total },
        }
      case 'propose_goal_change': {
        const value = Number(args.goal === 'sleep' ? args.value : Math.round(Number(args.value)))
        const ranges = { water: [500, 10000], calories: [500, 10000], sleep: [4, 12], exercise: [5, 300] }
        const range = ranges[args.goal]
        if (!range || !Number.isFinite(value) || value < range[0] || value > range[1]) return { error: 'invalid_goal_or_value' }
        setProposals((list) => [...list, { id: `${Date.now()}-${list.length}`, kind: 'goal', goal: args.goal, value }])
        return { status: 'shown_to_user_awaiting_confirmation' }
      }
      case 'propose_log_water': {
        const ml = Math.round(Number(args.ml))
        if (!Number.isFinite(ml) || ml < 50 || ml > 1000) return { error: 'invalid_amount' }
        setProposals((list) => [...list, { id: `${Date.now()}-${list.length}`, kind: 'water', ml }])
        return { status: 'shown_to_user_awaiting_confirmation' }
      }
      default:
        return { error: 'unknown_tool' }
    }
  }

  const ask = async (raw) => {
    const text = raw.trim().slice(0, 400)
    if (!text || loading) return

    abortRef.current?.abort()
    const controller = new AbortController()
    abortRef.current = controller

    setLoading(true)
    setErrorText('')
    setInput('')
    setTrace((list) => [...list, { type: 'user', text }])

    const contents = [...historyRef.current, { role: 'user', parts: [{ text }] }]
    let finalText = ''

    try {
      for (let step = 0; step < MAX_STEPS; step += 1) {
        const data = await callApi('/api/coach', { contents, language }, controller.signal)
        const content = data?.content
        if (!content || !Array.isArray(content.parts)) throw new Error('bad response')
        contents.push(content)

        const calls = content.parts.filter((part) => part.functionCall)
        const said = content.parts.filter((part) => typeof part.text === 'string').map((part) => part.text).join('').trim()

        if (calls.length === 0) {
          finalText = said
          break
        }

        const responses = []
        calls.forEach((part) => {
          const { name, args } = part.functionCall
          const result = runTool(name, args && typeof args === 'object' ? args : {})
          setTrace((list) => [...list, { type: 'tool', name, args: args || {}, result }])
          responses.push({ functionResponse: { name, response: result } })
        })
        contents.push({ role: 'user', parts: responses })
      }

      if (!finalText) finalText = 'I ran out of steps before finishing. Please ask again, a little more specifically.'
      setTrace((list) => [...list, { type: 'answer', text: finalText }])

      // Keep only plain text turns for follow-ups (no tool traffic to replay).
      historyRef.current = [
        ...historyRef.current,
        { role: 'user', parts: [{ text }] },
        { role: 'model', parts: [{ text: finalText.slice(0, 2900) }] },
      ].slice(-8)
    } catch (err) {
      if (err.name === 'AbortError') return
      setErrorText(ERRORS[err.kind] || ERRORS.generic)
    } finally {
      if (abortRef.current === controller) setLoading(false)
    }
  }

  const apply = (proposal) => {
    if (proposal.kind === 'water') {
      const now = new Date()
      addWaterEntry({
        id: Date.now(),
        ml: proposal.ml,
        timestamp: now.toISOString(),
        date: getTodayFormatted(),
        time: now.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' }),
      })
      toast(`Logged ${proposal.ml} ml`)
    } else if (proposal.goal === 'water') {
      setWaterGoal(proposal.value)
      toast('Water goal updated')
    } else if (proposal.goal === 'calories') {
      setCalorieGoal(proposal.value)
      toast('Calorie goal updated')
    } else {
      setGoalTargets({ [proposal.goal]: proposal.value })
      toast('Goal updated')
    }
    setProposals((list) => list.filter((item) => item.id !== proposal.id))
  }

  const dismiss = (id) => setProposals((list) => list.filter((item) => item.id !== id))

  const clear = () => {
    abortRef.current?.abort()
    historyRef.current = []
    setTrace([])
    setProposals([])
    setErrorText('')
    setLoading(false)
  }

  return (
    <div className="card">
      <CardHeader
        emoji="🧭"
        title="AI Coach"
        subtitle="An agent that reads your data with tools, runs the on-device forecast, and proposes changes you approve."
      />

      {localOnly && (
        <p className="mb-4 rounded-2xl bg-sky-50 px-4 py-3 text-sm text-sky-900 dark:bg-sky-950/30 dark:text-sky-200">
          {ERRORS.local}
        </p>
      )}

      {trace.length === 0 && (
        <div className="mb-4 flex flex-wrap gap-2">
          {CHIPS.map((chip) => (
            <button key={chip} type="button" onClick={() => ask(chip)} disabled={loading || localOnly} className="chip text-left">
              {chip}
            </button>
          ))}
        </div>
      )}

      {(trace.length > 0 || loading || errorText) && (
        <div ref={listRef} role="log" aria-live="polite" className="mb-4 max-h-[28rem] space-y-3 overflow-y-auto pr-1">
          {trace.map((item, index) => {
            if (item.type === 'user') {
              return (
                <div key={index} className="flex justify-end">
                  <p className="max-w-[85%] whitespace-pre-wrap break-words rounded-2xl rounded-br-md bg-indigo-600 px-4 py-2.5 text-sm text-white">
                    {item.text}
                  </p>
                </div>
              )
            }
            if (item.type === 'tool') {
              return (
                <details
                  key={index}
                  className="rounded-2xl border border-black/5 bg-gray-50/70 px-3 py-2 text-xs dark:border-white/10 dark:bg-white/5"
                >
                  <summary className="cursor-pointer font-mono font-semibold text-gray-700 dark:text-gray-200">
                    🔧 {item.name}({Object.keys(item.args).length ? JSON.stringify(item.args) : ''})
                    {item.result?.error ? ' ✗' : ' ✓'}
                  </summary>
                  <pre className="mt-2 max-h-48 overflow-auto whitespace-pre-wrap break-words text-[11px] text-gray-600 dark:text-gray-300">
                    {JSON.stringify(item.result, null, 2)}
                  </pre>
                </details>
              )
            }
            return (
              <div key={index} className="flex justify-start">
                <p className="max-w-[90%] whitespace-pre-wrap break-words rounded-2xl rounded-bl-md bg-gray-100 px-4 py-2.5 text-sm text-gray-900 dark:bg-white/10 dark:text-gray-100">
                  {item.text}
                </p>
              </div>
            )
          })}

          {loading && (
            <div className="flex justify-start">
              <div className="flex items-center gap-1.5 rounded-2xl rounded-bl-md bg-gray-100 px-4 py-3 dark:bg-white/10">
                {[0, 1, 2].map((i) => (
                  <span
                    key={i}
                    className="h-2 w-2 animate-pulse rounded-full bg-gray-400 dark:bg-gray-300"
                    style={{ animationDelay: `${i * 0.2}s` }}
                  />
                ))}
                <span className="sr-only">Thinking</span>
              </div>
            </div>
          )}

          {errorText && (
            <p role="alert" className="rounded-2xl bg-amber-50 px-4 py-2.5 text-sm text-amber-900 dark:bg-amber-950/30 dark:text-amber-200">
              {errorText}
            </p>
          )}
        </div>
      )}

      {proposals.length > 0 && (
        <div className="mb-4 space-y-2">
          <p className="field-label">The coach suggests (nothing changes until you tap Apply)</p>
          {proposals.map((proposal) => (
            <div
              key={proposal.id}
              className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-indigo-200 bg-indigo-50/70 p-3 dark:border-indigo-400/30 dark:bg-indigo-950/30"
            >
              <span className="min-w-0 break-words text-sm font-semibold text-gray-900 dark:text-white">
                {proposal.kind === 'water' ? `Log ${proposal.ml} ml of water now` : GOAL_LABELS[proposal.goal](proposal.value)}
              </span>
              <span className="flex gap-2">
                <button type="button" onClick={() => apply(proposal)} className="btn-primary">
                  Apply
                </button>
                <button type="button" onClick={() => dismiss(proposal.id)} className="btn-ghost">
                  Dismiss
                </button>
              </span>
            </div>
          ))}
        </div>
      )}

      <label htmlFor="coach-input" className="sr-only">
        Ask the coach
      </label>
      <textarea
        id="coach-input"
        value={input}
        onChange={(e) => setInput(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === 'Enter' && !e.shiftKey) {
            e.preventDefault()
            ask(input)
          }
        }}
        maxLength={400}
        rows={2}
        placeholder="Ask for a plan, an explanation, or a what-if…"
        className="field"
        disabled={localOnly}
      />
      <div className="mt-2 flex items-center justify-between gap-3">
        <span className="text-xs text-gray-400">{input.length} / 400</span>
        <div className="flex gap-2">
          {trace.length > 0 && (
            <button type="button" onClick={clear} className="btn-ghost">
              New chat
            </button>
          )}
          <button type="button" onClick={() => ask(input)} disabled={loading || localOnly || !input.trim()} className="btn-primary">
            Ask
          </button>
        </div>
      </div>

      <p className="mt-4 text-xs text-gray-500 dark:text-gray-400">
        The tools run on your device. Only your message and the tool results (daily numbers, forecast, goals; never notes) are
        sent to the AI.
      </p>
      <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
        Not medical advice. If you are struggling, please reach out to a professional or someone you trust.
      </p>
    </div>
  )
}

export default AgentCoach