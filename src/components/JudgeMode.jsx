import { useHealthData } from '../context/HealthDataContext'
import { generateDemoData, isDemo, withoutDemo } from '../utils/demoData'
import { useToast } from './Toast'
import { CardHeader } from './Ui'

const SCRIPT = [
  'Press Ctrl+K, type a normal sentence about your day, review the draft, save.',
  'Analytics: drag the what-if sliders in Mood forecast, then open the Model card.',
  'Model evaluation lab: run the walk-forward backtest and compare against the baselines.',
  'AI Coach: ask it to plan tomorrow and watch the tool calls it makes.',
  'Adaptive nudge: give a thumbs up or down and open "Why this suggestion?".',
  'Experiments: start a 14-day experiment and read the interim result.',
  'Settings: open Privacy and AI transparency and try Local-only mode.',
]

function JudgeMode() {
  const toast = useToast()
  const {
    moodEntries, sleepEntries, waterEntries, waterGoal, exerciseEntries, mealEntries,
    calorieGoal, medications, doseLogs, setAllData,
  } = useHealthData()

  const demoDays = new Set(moodEntries.filter(isDemo).map((entry) => entry.date)).size

  const load = () => {
    const message =
      demoDays > 0
        ? 'Refresh the demo profile? Existing demo entries are replaced. Your own entries are not touched.'
        : 'Add a 90-day demo profile? Demo entries are tagged, skip days where you already have mood entries, and can be removed in one click. They sync to your account until removed.'
    if (!window.confirm(message)) return

    const realMood = withoutDemo(moodEntries)
    const skip = new Set(realMood.map((entry) => entry.date))
    const demo = generateDemoData({ days: 90, skipDates: skip })

    setAllData(
      [...realMood, ...demo.moodEntries],
      [...withoutDemo(sleepEntries), ...demo.sleepEntries],
      [...withoutDemo(waterEntries), ...demo.waterEntries],
      waterGoal,
      [...withoutDemo(exerciseEntries), ...demo.exerciseEntries],
      [...withoutDemo(mealEntries), ...demo.mealEntries],
      calorieGoal,
      medications,
      doseLogs
    )
    toast(`Demo profile loaded (${new Set(demo.moodEntries.map((entry) => entry.date)).size} days)`)
  }

  const remove = () => {
    if (!window.confirm('Remove all demo entries? Your own entries stay.')) return
    setAllData(
      withoutDemo(moodEntries),
      withoutDemo(sleepEntries),
      withoutDemo(waterEntries),
      waterGoal,
      withoutDemo(exerciseEntries),
      withoutDemo(mealEntries),
      calorieGoal,
      medications,
      doseLogs
    )
    toast('Demo data removed')
  }

  return (
    <div className="card">
      <CardHeader
        emoji="🎓"
        title="Judge mode"
        subtitle="Fill the app with a realistic 90-day profile so every chart and model has data."
      />

      <div className="flex flex-wrap items-center gap-3">
        <button type="button" onClick={load} className="btn-primary">
          {demoDays > 0 ? 'Refresh demo profile' : 'Load 90-day demo profile'}
        </button>
        {demoDays > 0 && (
          <button type="button" onClick={remove} className="btn-ghost">
            Remove demo data
          </button>
        )}
        <span className="text-sm font-semibold text-gray-600 dark:text-gray-300">
          {demoDays > 0 ? `${demoDays} demo days loaded` : 'No demo data loaded'}
        </span>
      </div>

      <p className="field-label mt-6">Suggested demo flow</p>
      <ol className="space-y-2">
        {SCRIPT.map((step, index) => (
          <li
            key={step}
            className="flex items-start gap-3 rounded-2xl bg-gray-50 p-3 text-sm text-gray-800 dark:bg-white/5 dark:text-gray-100"
          >
            <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-indigo-600 text-xs font-bold text-white">
              {index + 1}
            </span>
            <span className="min-w-0 break-words">{step}</span>
          </li>
        ))}
      </ol>

      <p className="mt-4 text-xs text-gray-500 dark:text-gray-400">
        The demo has real patterns built in (sleep, exercise, weekends and friends raise mood; work days lower it), so the
        model has something true to find. It is synthetic and tagged, never mixed into your own days.
      </p>
    </div>
  )
}

export default JudgeMode