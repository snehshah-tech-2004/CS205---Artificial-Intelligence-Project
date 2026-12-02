import { useHealthData } from '../context/HealthDataContext'
import { useLanguage } from '../i18n/LanguageContext'
import { getTodayFormatted } from '../utils/helpers'
import { moodEmoji } from '../utils/moods'
import { useCountUp } from '../utils/useCountUp'
import ProgressRing from './ProgressRing'

const MOOD_GRADIENTS = {
  1: 'linear-gradient(135deg, #64748b 0%, #475569 50%, #1e293b 100%)',
  2: 'linear-gradient(135deg, #3b82f6 0%, #1d4ed8 50%, #1e3a8a 100%)',
  4: 'linear-gradient(135deg, #059669 0%, #0f766e 50%, #134e4a 100%)',
  5: 'linear-gradient(135deg, #d97706 0%, #c2410c 55%, #7c2d12 100%)',
}

const sum = (list, field) => list.reduce((total, item) => total + (Number(item[field]) || 0), 0)

function Tile({ tile, label, unit }) {
  const shown = useCountUp(tile.value)
  const text = Number.isInteger(tile.value) ? Math.round(shown) : shown.toFixed(1)

  return (
    <div className="flex items-center gap-3 rounded-2xl bg-white/15 p-3 backdrop-blur">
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
    </div>
  )
}

function TodayOverview({ user }) {
  const { t, locale } = useLanguage()
  const { moodEntries, sleepEntries, waterEntries, waterGoal, exerciseEntries, mealEntries, calorieGoal } =
    useHealthData()

  const today = getTodayFormatted()
  const onToday = (entries) => entries.filter((entry) => entry.date === today)

  const moods = onToday(moodEntries).filter((entry) => Number.isFinite(entry.mood))
  const moodAverage = moods.length ? sum(moods, 'mood') / moods.length : null
  const rounded = moodAverage === null ? 0 : Math.min(5, Math.max(1, Math.round(moodAverage)))

  const tiles = [
    { id: 'water', emoji: '💧', value: sum(onToday(waterEntries), 'ml'), target: waterGoal, unit: 'unit.ml' },
    { id: 'sleep', emoji: '😴', value: Number(sum(onToday(sleepEntries), 'hours').toFixed(1)), target: 8, unit: 'unit.h' },
    { id: 'exercise', emoji: '🏃', value: sum(onToday(exerciseEntries), 'duration'), target: 30, unit: 'unit.min' },
    { id: 'calories', emoji: '🍽️', value: sum(onToday(mealEntries), 'calories'), target: calorieGoal, unit: 'unit.kcal' },
  ]

  const hour = new Date().getHours()
  const greetingKey = hour < 12 ? 'overview.morning' : hour < 18 ? 'overview.afternoon' : 'overview.evening'
  const name = user?.displayName?.split(' ')[0] || user?.email?.split('@')[0] || ''
  const dateText = new Date().toLocaleDateString(locale, { weekday: 'long', month: 'long', day: 'numeric' })
  const gradient = MOOD_GRADIENTS[rounded]

  return (
    <section
      className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-indigo-500 via-indigo-600 to-indigo-800 p-5 text-white shadow-soft sm:p-7"
      style={gradient ? { backgroundImage: gradient } : undefined}
    >
      <div className="pointer-events-none absolute -right-16 -top-16 h-56 w-56 rounded-full bg-white/10 blur-2xl" />
      <div className="pointer-events-none absolute -bottom-20 left-1/3 h-48 w-48 rounded-full bg-white/10 blur-3xl" />

      <div className="relative flex items-center justify-between gap-4">
        <div className="min-w-0">
          <p className="text-sm font-medium text-white/80">{dateText}</p>
          <h2 className="mt-1 break-words text-2xl font-extrabold tracking-tight sm:text-3xl">
            {t(greetingKey, { name })}
          </h2>
          <p className="mt-2 max-w-md text-sm text-white/85">{t(`overview.msg.${rounded}`)}</p>
        </div>

        <div className="flex shrink-0 flex-col items-center gap-1">
          <div className="relative flex h-24 w-24 items-center justify-center sm:h-28 sm:w-28">
            <span className="absolute inset-0 animate-glow rounded-full bg-white/25 blur-xl" />
            <span className="absolute inset-2 rounded-full bg-white/20 ring-1 ring-white/40 backdrop-blur" />
            <span key={rounded} aria-hidden="true" className="relative animate-float text-5xl sm:text-6xl">
              {moodAverage === null ? '🫥' : moodEmoji(moodAverage)}
            </span>
          </div>
          <p className="text-xs font-bold text-white/90">
            {moodAverage === null ? t('overview.notLogged') : t(`mood.label.${rounded}`)}
          </p>
        </div>
      </div>

      <div className="relative mt-6 grid grid-cols-2 gap-3 lg:grid-cols-4">
        {tiles.map((tile) => (
          <Tile key={tile.id} tile={tile} label={t(`overview.${tile.id}`)} unit={t(tile.unit)} />
        ))}
      </div>
    </section>
  )
}

export default TodayOverview