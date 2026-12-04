import { useHealthData } from '../context/HealthDataContext'
import { useLanguage } from '../i18n/LanguageContext'
import { getTodayFormatted } from '../utils/helpers'
import { MOOD_EMOJI } from '../utils/moods'
import { useCountUp } from '../utils/useCountUp'
import { useStreak } from '../utils/streaks'
import { useDailyGoals } from '../utils/useDailyGoals'
import { useGoalTargets } from '../utils/goals'
import { useProgress } from '../utils/progress'
import ProgressRing from './ProgressRing'
import Buddy from './Buddy'
import { useToast } from './Toast'

const MOOD_GLOW = {
  1: '#94a3b8',
  2: '#60a5fa',
  4: '#34d399',
  5: '#fbbf24',
}

const sum = (list, field) => list.reduce((total, item) => total + (Number(item[field]) || 0), 0)

function Tile({ tile, label, unit, action }) {
  const shown = useCountUp(tile.value)
  const text = Number.isInteger(tile.value) ? Math.round(shown) : shown.toFixed(1)

  return (
    <div className="relative flex items-center gap-3 rounded-2xl bg-white/15 p-3 backdrop-blur">
      <ProgressRing value={tile.value / tile.target} size={56} stroke={6} className="text-white" trackClass="stroke-white/25">
        <span aria-hidden="true" className="text-lg">{tile.emoji}</span>
      </ProgressRing>
      <div className="min-w-0">
        <p className="truncate text-xs font-medium text-white/80">{label}</p>
        <p className="text-lg font-extrabold leading-tight">{text}</p>
        <p className="truncate text-xs text-white/70">
          / {tile.target} {unit}
        </p>
      </div>
      {action}
    </div>
  )
}

function TodayOverview({ user }) {
  const { t, locale } = useLanguage()
  const toast = useToast()
  const streak = useStreak()
  const goalsProgress = useDailyGoals()
  const targets = useGoalTargets()
  const progress = useProgress()
  const {
    moodEntries,
    sleepEntries,
    waterEntries,
    waterGoal,
    exerciseEntries,
    mealEntries,
    calorieGoal,
    addMoodEntry,
    addWaterEntry,
  } = useHealthData()

  const today = getTodayFormatted()
  const onToday = (entries) => entries.filter((entry) => entry.date === today)

  const moods = onToday(moodEntries).filter((entry) => Number.isFinite(entry.mood))
  const moodAverage = moods.length ? sum(moods, 'mood') / moods.length : null
  const rounded = moodAverage === null ? 0 : Math.min(5, Math.max(1, Math.round(moodAverage)))

  const bucket = moodAverage === null ? 'none' : rounded <= 2 ? 'low' : rounded === 3 ? 'mid' : 'high'
  const buddyLines = [1, 2, 3].map((n) => t(`buddy.say.${bucket}.${n}`))

  const stamp = () => {
    const now = new Date()
    return {
      id: Date.now(),
      timestamp: now.toISOString(),
      date: today,
      time: now.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' }),
    }
  }

  const logMood = (mood) => {
    addMoodEntry({ ...stamp(), mood, note: '', tags: [] })
    toast(t('toast.mood'))
  }

  const addWater = () => {
    addWaterEntry({ ...stamp(), ml: 250 })
    toast(t('toast.water'))
  }

  const tiles = [
    {
      id: 'water',
      emoji: '💧',
      value: sum(onToday(waterEntries), 'ml'),
      target: waterGoal,
      unit: 'unit.ml',
      action: (
        <button
          type="button"
          onClick={addWater}
          aria-label={t('water.add250')}
          title={t('water.add250')}
          className="absolute right-2 top-2 flex h-9 min-w-[2.25rem] items-center justify-center rounded-full bg-white/25 px-2 text-xs font-extrabold hover:bg-white/40"
        >
          +250
        </button>
      ),
    },
    {
      id: 'sleep',
      emoji: '😴',
      value: Number(sum(onToday(sleepEntries), 'hours').toFixed(1)),
      target: targets.sleep,
      unit: 'unit.h',
    },
    {
      id: 'exercise',
      emoji: '🏃',
      value: sum(onToday(exerciseEntries), 'duration'),
      target: targets.exercise,
      unit: 'unit.min',
    },
    {
      id: 'calories',
      emoji: '🍽️',
      value: sum(onToday(mealEntries), 'calories'),
      target: calorieGoal,
      unit: 'unit.kcal',
    },
  ]

  const hour = new Date().getHours()
  const greetingKey = hour < 12 ? 'overview.morning' : hour < 18 ? 'overview.afternoon' : 'overview.evening'
  const name = user?.displayName?.split(' ')[0] || user?.email?.split('@')[0] || ''
  const dateText = new Date().toLocaleDateString(locale, { weekday: 'long', month: 'long', day: 'numeric' })
  const glow = MOOD_GLOW[rounded]

  return (
    <section className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-indigo-500 via-indigo-600 to-indigo-700 p-5 text-white shadow-soft sm:p-7">
      {glow && (
        <>
          <div
            className="pointer-events-none absolute -right-10 -top-10 h-64 w-64 rounded-full opacity-60 blur-3xl transition-colors duration-700"
            style={{ backgroundColor: glow }}
          />
          <div
            className="pointer-events-none absolute -bottom-16 left-1/4 h-48 w-48 rounded-full opacity-30 blur-3xl transition-colors duration-700"
            style={{ backgroundColor: glow }}
          />
        </>
      )}
      <div className="pointer-events-none absolute -right-16 -top-16 h-56 w-56 rounded-full bg-white/10 blur-2xl" />
      <div className="pointer-events-none absolute -bottom-20 left-1/3 h-48 w-48 rounded-full bg-white/10 blur-3xl" />

      <div className="relative flex items-start justify-between gap-4">
        <div className="min-w-0">
          <p className="text-sm font-medium text-white/80">{dateText}</p>
          <h2 className="mt-1 break-words text-2xl font-extrabold tracking-tight sm:text-3xl">
            {t(greetingKey, { name })}
          </h2>
          <p className="mt-2 max-w-md text-sm text-white/85">{t(`overview.msg.${rounded}`)}</p>
          <div className="mt-3 flex flex-wrap gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white/20 px-3 py-1 text-xs font-bold backdrop-blur">
              <span aria-hidden="true" className={streak.current > 0 ? 'animate-float' : 'grayscale'}>🔥</span>
              {streak.current > 0 ? t('streak.badge', { n: streak.current }) : t('streak.none')}
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white/20 px-3 py-1 text-xs font-bold backdrop-blur">
              <span aria-hidden="true">🎯</span>
              {t('goals.badge', { done: goalsProgress.done, total: goalsProgress.total })}
            </span>
          </div>

          {moodAverage === null && (
            <div className="mt-4">
              <p className="mb-2 text-xs font-semibold text-white/85">{t('mood.question')}</p>
              <div className="flex flex-wrap gap-2">
                {[1, 2, 3, 4, 5].map((mood) => (
                  <button
                    key={mood}
                    type="button"
                    onClick={() => logMood(mood)}
                    aria-label={t(`mood.label.${mood}`)}
                    title={t(`mood.label.${mood}`)}
                    className="flex h-12 w-12 items-center justify-center rounded-full bg-white/20 text-2xl backdrop-blur transition-transform hover:scale-110 hover:bg-white/35"
                  >
                    <span aria-hidden="true">{MOOD_EMOJI[mood]}</span>
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>

        <div className="flex shrink-0 flex-col items-center gap-1.5">
          <Buddy mood={moodAverage} level={progress.level} lines={buddyLines} size={104} />
          <p className="text-xs font-bold text-white/90">
            {moodAverage === null ? t('overview.notLogged') : t(`mood.label.${rounded}`)}
          </p>
          <span className="rounded-full bg-white/20 px-2.5 py-0.5 text-[11px] font-bold backdrop-blur">
            {t('buddy.level', { level: progress.level })} · {t(`buddy.title.${Math.min(progress.level, 8)}`)}
          </span>
        </div>
      </div>

      <div className="relative mt-6 grid grid-cols-2 gap-3 lg:grid-cols-4">
        {tiles.map((tile) => (
          <Tile key={tile.id} tile={tile} label={t(`overview.${tile.id}`)} unit={t(tile.unit)} action={tile.action} />
        ))}
      </div>
    </section>
  )
}

export default TodayOverview