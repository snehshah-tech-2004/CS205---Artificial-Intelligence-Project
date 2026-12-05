import { useLanguage } from '../i18n/LanguageContext'
import { useProgress } from '../utils/progress'
import { useStreak } from '../utils/streaks'
import { Icon } from './Icons'
import Logo from './Logo'

function Sidebar({ tabs, activeTab, onNavigate }) {
  const { t } = useLanguage()
  const progress = useProgress()
  const streak = useStreak()
  const percent = Math.round(progress.progress * 100)

  const itemClass = (active) =>
    `flex min-h-[44px] w-full items-center gap-3 rounded-xl px-3.5 text-sm font-semibold transition-colors ${
      active
        ? 'bg-indigo-600 text-white shadow-md'
        : 'text-gray-600 hover:bg-black/5 dark:text-gray-300 dark:hover:bg-white/10'
    }`

  return (
    <aside className="sticky top-0 hidden h-screen w-64 shrink-0 flex-col overflow-y-auto border-r border-black/5 bg-white/60 p-4 backdrop-blur-xl dark:border-white/10 dark:bg-gray-900/50 lg:flex">
      <div className="mb-5 flex items-center gap-3 px-1">
        <Logo className="h-11 w-11 shrink-0" />
        <p className="text-base font-extrabold leading-tight tracking-tight text-gray-900 dark:text-white">{t('app.title')}</p>
      </div>

      <button
        type="button"
        onClick={() => window.dispatchEvent(new Event('open-palette'))}
        className="mb-5 flex min-h-[44px] w-full items-center gap-2.5 rounded-xl border border-black/5 bg-white/80 px-3 text-left text-sm text-gray-500 hover:bg-white dark:border-white/10 dark:bg-white/5 dark:text-gray-400 dark:hover:bg-white/10"
      >
        <Icon name="search" className="h-4 w-4 shrink-0" />
        <span className="min-w-0 flex-1 truncate">{t('cmd.search')}</span>
        <kbd className="rounded-md border border-black/10 bg-gray-50 px-1.5 py-0.5 text-[10px] font-bold text-gray-500 dark:border-white/15 dark:bg-white/10 dark:text-gray-300">
          Ctrl K
        </kbd>
      </button>

      <nav aria-label={t('nav.main')} className="space-y-1">
        {tabs.map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => onNavigate(tab.id)}
            aria-current={activeTab === tab.id ? 'page' : undefined}
            className={itemClass(activeTab === tab.id)}
          >
            <Icon name={tab.icon} className="h-5 w-5" />
            {t(`tab.${tab.id}`)}
          </button>
        ))}
        <div className="my-2 h-px bg-black/5 dark:bg-white/10" />
        <button
          type="button"
          onClick={() => onNavigate('settings')}
          aria-current={activeTab === 'settings' ? 'page' : undefined}
          className={itemClass(activeTab === 'settings')}
        >
          <Icon name="settings" className="h-5 w-5" />
          {t('tab.settings')}
        </button>
      </nav>

      <div className="mt-auto rounded-2xl bg-gradient-to-br from-indigo-500 to-indigo-800 p-4 text-white shadow-lg">
        <div className="flex items-center gap-3">
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-white/20 text-lg font-extrabold">
            {progress.level}
          </span>
          <div className="min-w-0">
            <p className="truncate text-sm font-extrabold">{t(`buddy.title.${Math.min(progress.level, 8)}`)}</p>
            <p className="text-xs text-white/75">{t('buddy.level', { level: progress.level })}</p>
          </div>
        </div>
        <div
          role="progressbar"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={percent}
          className="my-3 h-2 overflow-hidden rounded-full bg-white/25"
        >
          <div className="h-full rounded-full bg-white transition-all duration-700" style={{ width: `${percent}%` }} />
        </div>
        <p className="flex items-center justify-between text-xs font-semibold text-white/90">
          <span>{t('quests.xpTotal', { n: progress.xp })}</span>
          <span>🔥 {streak.current}</span>
        </p>
      </div>
    </aside>
  )
}

export default Sidebar