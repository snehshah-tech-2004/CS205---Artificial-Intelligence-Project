import { setLocalOnly, useLocalOnly } from '../utils/privacy'
import { CardHeader } from './Ui'

const ROWS = [
  { feature: 'Mood forecast, what-if sliders, Evaluation lab', where: 'device', sent: 'Nothing. The model is trained and run in your browser.' },
  { feature: 'Adaptive nudges, Experiments, Drivers, Rhythm', where: 'device', sent: 'Nothing. All maths runs locally.' },
  { feature: 'AI insights, Weekly report', where: 'cloud', sent: 'Daily numbers and activity-tag ids for recent days. Never your notes.' },
  { feature: 'Ask your data', where: 'cloud', sent: 'The same daily numbers plus your last few chat messages.' },
  { feature: 'Smart Capture (Ctrl+K)', where: 'cloud', sent: 'The one sentence you type.' },
  { feature: 'Journaling prompts', where: 'cloud', sent: 'Your current mood number and tag ids.' },
  { feature: 'Note themes', where: 'cloud', sent: 'Your recent notes, only after you confirm.' },
  { feature: 'AI Coach', where: 'cloud', sent: 'Your messages and the results of the tools it calls (summaries, forecast numbers, goals).' },
]

function PrivacyPanel() {
  const localOnly = useLocalOnly()

  return (
    <div className="card">
      <CardHeader
        emoji="🛡️"
        title="Privacy and AI transparency"
        subtitle="What stays on your device, what goes to the cloud AI, and how to turn the cloud off."
      />

      <div className="mb-5 flex items-center justify-between gap-4 rounded-2xl border border-black/5 bg-gray-50/70 p-4 dark:border-white/10 dark:bg-white/5">
        <div className="min-w-0">
          <p className="text-sm font-semibold text-gray-900 dark:text-white">Local-only mode</p>
          <p className="text-xs text-gray-500 dark:text-gray-400">
            Use built-in summaries, keyword counts, simple capture and forecast tools instantly. Open-ended Gemini generation requires cloud access.
          </p>
        </div>
        <button
          type="button"
          role="switch"
          aria-checked={localOnly}
          aria-label="Local-only mode"
          onClick={() => setLocalOnly(!localOnly)}
          className="flex h-11 shrink-0 items-center"
        >
          <span className={`relative h-7 w-12 rounded-full transition-colors ${localOnly ? 'bg-indigo-600' : 'bg-gray-300 dark:bg-gray-600'}`}>
            <span
              className={`absolute left-0.5 top-0.5 h-6 w-6 rounded-full bg-white shadow transition-transform ${localOnly ? 'translate-x-5' : ''}`}
            />
          </span>
        </button>
      </div>

      <ul className="space-y-2">
        {ROWS.map((row) => (
          <li key={row.feature} className="rounded-2xl bg-gray-50 p-3 dark:bg-white/5">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-sm font-semibold text-gray-900 dark:text-white">{row.feature}</span>
              <span
                className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                  row.where === 'device'
                    ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-300'
                    : 'bg-sky-100 text-sky-800 dark:bg-sky-950/50 dark:text-sky-300'
                }`}
              >
                {row.where === 'device' ? 'On device' : 'Cloud AI'}
              </span>
            </div>
            <p className="mt-1 break-words text-xs text-gray-600 dark:text-gray-300">{row.sent}</p>
          </li>
        ))}
      </ul>

      <div className="mt-5 space-y-2 text-xs text-gray-600 dark:text-gray-300">
        <p>
          <strong>Cloud sync:</strong> when you are signed in, all your entries, including notes, are saved to your own
          Firestore document so they follow you across devices. The encrypted backup in Data is separate.
        </p>
        <p>
          <strong>Cloud AI:</strong> requests go through a server function that checks you are signed in and rate-limits
          you. Journal notes are never part of the standard summaries.
        </p>
        <p>
          <strong>Limits:</strong> this is not a medical tool. The mood model learns only from your own days, so with little
          data it can be wrong; the Evaluation lab shows exactly how often. AI text can also be wrong or biased, and
          nothing here is a diagnosis. If you are struggling, please contact a professional or someone you trust.
        </p>
      </div>
    </div>
  )
}

export default PrivacyPanel