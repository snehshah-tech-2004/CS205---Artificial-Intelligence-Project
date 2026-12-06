import { useEffect, useMemo, useState } from 'react'
import { useHealthData } from '../context/HealthDataContext'
import { dailyAverages } from '../utils/analytics'
import { getTodayFormatted } from '../utils/helpers'
import { ARMS, CONTEXTS, choose, contextFromMood, loadBandit, loadPick, posterior, recordReward, saveBandit, savePick } from '../utils/nudges'
import { useBreathing } from './BreathingContext'
import { useToast } from './Toast'
import { CardHeader } from './Ui'

function NudgeCard() {
  const { moodEntries, addWaterEntry } = useHealthData()
  const toast = useToast()
  const openBreathing = useBreathing()
  const today = getTodayFormatted()

  const [bandit, setBandit] = useState(loadBandit)
  const [pick, setPick] = useState(loadPick)

  const ctx = useMemo(() => {
    const byDay = dailyAverages(moodEntries, 'mood')
    const last = Object.keys(byDay).filter((key) => !key.includes('NaN')).sort().pop()
    return contextFromMood(last ? byDay[last] : null)
  }, [moodEntries])

  const newPick = (exclude = null) => {
    const result = choose(bandit, ctx, exclude)
    const next = { date: today, ctx, arm: result.arm, exploring: result.exploring, samples: result.samples, answered: null }
    savePick(next)
    setPick(next)
  }

  useEffect(() => {
    if (!pick || pick.date !== today) newPick()
  }, [])

  const give = (reward) => {
    if (!pick || pick.answered !== null) return
    const next = recordReward(bandit, pick.ctx, pick.arm, reward, today)
    saveBandit(next)
    setBandit(next)
    const updated = { ...pick, answered: reward ? 1 : 0 }
    savePick(updated)
    setPick(updated)
    toast(reward ? 'Noted. I will suggest this more often.' : 'Noted. I will suggest this less often.')
  }

  const arm = pick ? ARMS.find((item) => item.id === pick.arm) : null
  if (!pick || !arm) return null

  const act = () => {
    if (arm.action === 'breathe') openBreathing()
    if (arm.action === 'water') {
      const now = new Date()
      addWaterEntry({
        id: Date.now(),
        ml: 250,
        timestamp: now.toISOString(),
        date: today,
        time: now.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' }),
      })
      toast('Logged 250 ml')
    }
  }

  const rows = ARMS.map((item) => {
    const { a, b } = posterior(bandit, pick.ctx, item.id)
    return { item, mean: a / (a + b), n: a + b - 2, sample: pick.samples?.[item.id] }
  }).sort((x, y) => y.mean - x.mean)
  const feedbackCount = rows.reduce((sum, row) => sum + row.n, 0)

  return (
    <div className="card">
      <CardHeader
        emoji="🎯"
        title="Adaptive nudge"
        subtitle="One small suggestion a day. It learns from your thumbs which activities actually help you."
      />

      <div className="mb-4 flex items-center gap-4 rounded-2xl bg-indigo-50 p-4 dark:bg-indigo-950/50">
        <span aria-hidden="true" className="text-4xl">{arm.emoji}</span>
        <div className="min-w-0 flex-1">
          <p className="break-words text-base font-extrabold text-gray-900 dark:text-white">{arm.title}</p>
          <p className="text-xs text-gray-600 dark:text-gray-300">
            {CONTEXTS[pick.ctx]} ·{' '}
            {pick.exploring ? 'exploring: trying something less proven' : 'exploiting: your best-rated activity so far'}
          </p>
        </div>
        {arm.action && (
          <button type="button" onClick={act} className="btn-primary shrink-0">
            {arm.action === 'breathe' ? 'Start' : 'Log it'}
          </button>
        )}
      </div>

      <div className="flex flex-wrap items-center gap-2">
        {pick.answered === null ? (
          <>
            <button type="button" onClick={() => give(true)} className="chip">👍 This helped</button>
            <button type="button" onClick={() => give(false)} className="chip">👎 Not for me</button>
          </>
        ) : (
          <span className="text-sm font-semibold text-emerald-700 dark:text-emerald-300">Thanks, the nudge learned from that.</span>
        )}
        <button type="button" onClick={() => newPick(pick.arm)} className="btn-ghost">Another suggestion</button>
      </div>

      <details className="group mt-5 rounded-2xl border border-black/5 bg-gray-50/70 p-4 dark:border-white/10 dark:bg-white/5">
        <summary className="flex min-h-[28px] cursor-pointer list-none items-center justify-between text-sm font-bold text-gray-900 dark:text-white [&::-webkit-details-marker]:hidden">
          Why this suggestion?
          <span className="text-gray-400 transition-transform group-open:rotate-180">▾</span>
        </summary>
        <p className="mt-3 text-xs text-gray-600 dark:text-gray-300">
          Method: Thompson sampling. Each activity has a belief about "helps me", starting at 50/50 and updated by your
          thumbs. Each time, one value is drawn from every belief and the highest wins, so proven activities are chosen
          often but unproven ones still get a chance. Beliefs are kept separately for {Object.values(CONTEXTS).join(', ').toLowerCase()}.
        </p>
        <ul className="mt-3 space-y-2">
          {rows.map(({ item, mean, n, sample }) => (
            <li key={item.id}>
              <div className="mb-1 flex items-center justify-between gap-3 text-xs">
                <span className={`min-w-0 truncate font-semibold ${item.id === pick.arm ? 'text-indigo-700 dark:text-indigo-300' : 'text-gray-800 dark:text-gray-100'}`}>
                  {item.emoji} {item.title}
                  {item.id === pick.arm ? '  ← picked' : ''}
                </span>
                <span className="shrink-0 tabular-nums text-gray-600 dark:text-gray-300">
                  {Math.round(mean * 100)}% · {n} vote{n === 1 ? '' : 's'}
                  {sample !== undefined ? ` · draw ${sample.toFixed(2)}` : ''}
                </span>
              </div>
              <div className="h-2 rounded-full bg-gray-200 dark:bg-white/10">
                <div
                  className={`h-full rounded-full ${item.id === pick.arm ? 'bg-indigo-600' : 'bg-gray-400 dark:bg-gray-500'}`}
                  style={{ width: `${mean * 100}%` }}
                />
              </div>
            </li>
          ))}
        </ul>
        <p className="mt-3 text-xs text-gray-500 dark:text-gray-400">
          {feedbackCount === 0
            ? 'No votes yet in this situation, so every activity is equally likely.'
            : `${feedbackCount} vote${feedbackCount === 1 ? '' : 's'} so far in this situation.`}
        </p>
      </details>

      <p className="mt-4 text-xs text-gray-500 dark:text-gray-400">
        Learned on your device only. Light wellbeing suggestions, not medical advice.
      </p>
    </div>
  )
}

export default NudgeCard