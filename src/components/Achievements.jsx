import { useLanguage } from '../i18n/LanguageContext'
import { useAchievements } from '../utils/achievements'
import { CardHeader } from './Ui'

function Achievements() {
  const { t } = useLanguage()
  const { items } = useAchievements()
  const unlocked = items.filter((item) => item.unlocked).length

  return (
    <div className="card">
      <CardHeader
        emoji="🏆"
        title={t('ach.title')}
        subtitle={t('ach.progress', { n: unlocked, total: items.length })}
      />
      <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        {items.map((item) => {
          const percent = Math.min(100, Math.round((item.value / item.target) * 100))
          return (
            <li
              key={item.id}
              className={`min-w-0 rounded-2xl border p-3 text-center ${
                item.unlocked
                  ? 'border-amber-200 bg-gradient-to-b from-amber-50 to-white dark:border-amber-500/30 dark:from-amber-950/30 dark:to-transparent'
                  : 'border-black/5 bg-gray-50/70 dark:border-white/10 dark:bg-white/5'
              }`}
            >
              <div
                aria-hidden="true"
                className={`mx-auto mb-2 flex h-14 w-14 items-center justify-center rounded-full text-3xl ${
                  item.unlocked
                    ? 'bg-amber-100 shadow-md dark:bg-amber-900/40'
                    : 'bg-gray-200 opacity-60 grayscale dark:bg-gray-700'
                }`}
              >
                {item.emoji}
              </div>
              <p className="text-sm font-bold text-gray-900 dark:text-white">{t(`ach.${item.id}.title`)}</p>
              <p className="mt-0.5 text-xs text-gray-500 dark:text-gray-400">{t(`ach.${item.id}.desc`)}</p>
              {!item.unlocked && (
                <>
                  <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-gray-200 dark:bg-white/10">
                    <div className="h-full rounded-full bg-indigo-500" style={{ width: `${percent}%` }} />
                  </div>
                  <p className="mt-1 text-[11px] font-semibold text-gray-500 dark:text-gray-400">
                    {Math.min(item.value, item.target)}/{item.target}
                  </p>
                </>
              )}
              {item.unlocked && (
                <p className="mt-2 text-[11px] font-bold text-amber-600 dark:text-amber-300">✓</p>
              )}
            </li>
          )
        })}
      </ul>
    </div>
  )
}

export default Achievements