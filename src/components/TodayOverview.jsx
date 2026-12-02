import { useHealthData } from '../context/HealthDataContext'
import { useLanguage } from '../i18n/LanguageContext'
import { getTodayFormatted } from '../utils/helpers'
import { moodEmoji } from '../utils/moods'
import ProgressRing from './ProgressRing'

const sum = (list, field) => list.reduce((total, item) => total + (Number(item[field]) || 0), 0)

function TodayOverview({ user }) {
  const { t, locale } = useLanguage()
  const { moodEntries, sleepEntries, waterEntries, waterGoal, exerciseEntries, mealEntries, calorieGoal } =
    useHealthData()

  const today = getTodayFormatted()
  const onToday = (entries) => entries.filter((entry) => entry.date === today)

  const moods = onToday(moodEntries).filter((entry) => Number.isFinite(entry.mood))
  const moodAverage = moods.length ? sum(moods, 'mood') / moods.length : null

  const tiles = [
    {
      id: 'water',
      emoji: '💧',
      value: sum(onToday(waterEntries), 'ml'),
      target: waterGoal,
      unit: 'unit.ml',
    },
    {
      id: 'sleep',
      emoji: '😴',
      value: Number(sum(onToday(sleepEntries), 'hours').toFixed(1)),
      target: 8,
      unit: 'unit.h',
    },
    {
      id: 'exercise',
      emoji: '🏃',
      value: sum(onToday(exerciseEntries), 'duration'),
      target: 30,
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

  return (
    <section className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-indigo-500 via-indigo-600 to-indigo-800 p-5 text-white shadow-soft sm:p-7">
      <div className="pointer-events-none absolute -right-16 -top-16 h-56 w-56 rounded-full bg-white/10 blur-2xl" />
      <div className="pointer-events-none absolute -bottom-20 left-1/3 h-48 w-48 rounded-full bg-white/10 blur-3xl" />

      <div className="relative flex flex-wrap items-start justify-between gap-4">
        <div className="min-w-0">
          <p className="text-sm font-medium text-white/80">{dateText}</p>
          <h2 className="mt-1 break-words text-2xl font-extrabold tracking-tight sm:text-3xl">
            {t(greetingKey, { name })}
          </h2>
        </div>

        <div className="flex items-center gap-3 rounded-2xl bg-white/15 px-4 py-2.5 backdrop-blur">
          <span aria-hidden="true" className="text-3xl">
            {moodAverage === null ? '🫥' : moodEmoji(moodAverage)}
          </span>
          <div>
            <p className="text-xs font-medium text-white/75">{t('overview.moodToday')}</p>
            <p className="text-sm font-bold">
              {moodAverage === null ? t('overview.notLogged') : t(`mood.label.${Math.round(moodAverage)}`)}
            </p>
          </div>
        </div>
      </div>

      <div className="relative mt-6 grid grid-cols-2 gap-3 lg:grid-cols-4">
        {tiles.map((tile) => (
          <div key={tile.id} className="flex items-center gap-3 rounded-2xl bg-white/15 p-3 backdrop-blur">
            <ProgressRing
              value={tile.value / tile.target}
              size={56}
              stroke={6}
              className="text-white"
              trackClass="stroke-white/25"
            >
              <span aria-hidden="true" className="text-lg">{tile.emoji}</span>
            </ProgressRing>
            <div className="min-w-0">
              <p className="truncate text-xs font-medium text-white/80">{t(`overview.${tile.id}`)}</p>
              <p className="text-lg font-extrabold leading-tight">{tile.value}</p>
              <p className="truncate text-xs text-white/70">
                / {tile.target} {t(tile.unit)}
              </p>
            </div>
          </div>
        ))}
      </div>
    </section>
  )
}

export default TodayOverview