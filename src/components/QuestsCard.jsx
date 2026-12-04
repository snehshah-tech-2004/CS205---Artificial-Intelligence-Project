import { useEffect, useRef } from 'react'
import { useLanguage } from '../i18n/LanguageContext'
import { useToast } from './Toast'
import { fireConfetti } from '../utils/confetti'
import { getTodayFormatted } from '../utils/helpers'
import { QUEST_BONUS, useProgress, useTodayQuests } from '../utils/progress'
import { CardHeader } from './Ui'

const LEVEL_KEY = 'buddyLevelSeen'
const QUEST_KEY = 'questsCelebratedOn'

function QuestsCard() {
  const { t } = useLanguage()
  const toast = useToast()
  const progress = useProgress()
  const quests = useTodayQuests()
  const allDone = quests.every((quest) => quest.done)
  const firstRun = useRef(true)

  useEffect(() => {
    let seen = null
    try {
      seen = Number(localStorage.getItem(LEVEL_KEY)) || null
    } catch {
      seen = null
    }

    const store = (value) => {
      try {
        localStorage.setItem(LEVEL_KEY, String(value))
      } catch {
        /* ignore */
      }
    }

    if (seen === null) {
      store(progress.level)
      return
    }
    if (progress.level > seen) {
      store(progress.level)
      fireConfetti({ count: 120 })
      toast(t('buddy.levelUp', { level: progress.level }))
    }
  }, [progress.level])

  useEffect(() => {
    const today = getTodayFormatted()

    if (firstRun.current) {
      firstRun.current = false
      if (allDone) {
        try {
          localStorage.setItem(QUEST_KEY, today)
        } catch {
          /* ignore */
        }
      }
      return
    }

    if (!allDone) return
    try {
      if (localStorage.getItem(QUEST_KEY) === today) return
      localStorage.setItem(QUEST_KEY, today)
    } catch {
      return
    }
    fireConfetti()
    toast(t('quests.allDone'))
  }, [allDone])

  const doneCount = quests.filter((quest) => quest.done).length
  const titleLevel = Math.min(progress.level, 8)

  return (
    <div className="card">
      <CardHeader emoji="🎮" title={t('quests.title')} subtitle={t('quests.subtitle')} />

      <div className="mb-5 flex items-center gap-4 rounded-2xl bg-indigo-50 p-4 dark:bg-indigo-950/50">
        <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-indigo-400 to-indigo-700 text-2xl font-extrabold text-white shadow-lg">
          {progress.level}
        </div>
        <div className="min-w-0 flex-1">
          <p className="text-sm font-extrabold text-gray-900 dark:text-white">
            {t(`buddy.title.${titleLevel}`)}
            {progress.level > 8 ? ' ★' : ''}
          </p>
          <div
            role="progressbar"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={Math.round(progress.progress * 100)}
            className="my-1.5 h-2.5 w-full overflow-hidden rounded-full bg-white dark:bg-white/10"
          >
            <div
              className="h-full rounded-full bg-gradient-to-r from-indigo-400 to-indigo-600 transition-all duration-700"
              style={{ width: `${Math.round(progress.progress * 100)}%` }}
            />
          </div>
          <p className="text-xs text-gray-600 dark:text-gray-300">
            {t('quests.xpToNext', { n: progress.needed - progress.into, level: progress.level + 1 })} ·{' '}
            {t('quests.xpTotal', { n: progress.xp })}
          </p>
        </div>
      </div>

      <ul className="space-y-2">
        {quests.map((quest) => {
          const percent = Math.min(100, Math.round((quest.value / quest.target) * 100))
          return (
            <li
              key={quest.id}
              className={`flex items-center gap-3 rounded-2xl p-3 transition-colors ${
                quest.done ? 'bg-emerald-50 dark:bg-emerald-950/40' : 'bg-gray-50 dark:bg-white/5'
              }`}
            >
              <span
                aria-hidden="true"
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white text-xl shadow-sm dark:bg-gray-800"
              >
                {quest.done ? '✅' : quest.emoji}
              </span>
              <div className="min-w-0 flex-1">
                <p
                  className={`break-words text-sm font-semibold ${
                    quest.done ? 'text-emerald-800 dark:text-emerald-300' : 'text-gray-900 dark:text-gray-100'
                  }`}
                >
                  {t(`quest.${quest.id}`, { n: quest.target })}
                </p>
                {quest.target > 1 && (
                  <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-gray-200 dark:bg-white/10">
                    <div
                      className={`h-full rounded-full transition-all duration-500 ${quest.done ? 'bg-emerald-500' : 'bg-indigo-500'}`}
                      style={{ width: `${percent}%` }}
                    />
                  </div>
                )}
              </div>
              {quest.target > 1 && (
                <span className="shrink-0 text-xs font-bold tabular-nums text-gray-500 dark:text-gray-400">
                  {Math.min(quest.value, quest.target)}/{quest.target}
                </span>
              )}
            </li>
          )
        })}
      </ul>

      <div className="mt-4 flex flex-wrap items-center justify-between gap-2 text-xs font-semibold text-gray-500 dark:text-gray-400">
        <span>{t('quests.progress', { done: doneCount, total: quests.length })}</span>
        <span className={allDone ? 'text-emerald-600 dark:text-emerald-400' : ''}>
          {allDone ? `🎉 ${t('quests.allDone')}` : t('quests.bonus', { n: QUEST_BONUS })}
        </span>
        <span>🏅 {t('quests.perfectDays', { n: progress.perfectDays })}</span>
      </div>
    </div>
  )
}

export default QuestsCard