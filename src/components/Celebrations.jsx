import { useEffect } from 'react'
import { useLanguage } from '../i18n/LanguageContext'
import { useToast } from './Toast'
import { useDailyGoals } from '../utils/useDailyGoals'
import { useAchievements } from '../utils/achievements'
import { fireConfetti } from '../utils/confetti'
import { getTodayFormatted } from '../utils/helpers'

const GOALS_KEY = 'goalsCelebratedOn'
const ACH_KEY = 'achievementsSeen'

function Celebrations() {
  const { t } = useLanguage()
  const toast = useToast()
  const { allDone } = useDailyGoals()
  const { items } = useAchievements()

  useEffect(() => {
    if (!allDone) return
    const today = getTodayFormatted()
    try {
      if (localStorage.getItem(GOALS_KEY) === today) return
      localStorage.setItem(GOALS_KEY, today)
    } catch (error) {
      return
    }
    fireConfetti()
    toast(t('celebrate.goals'))
  }, [allDone])

  const unlockedKey = items.filter((item) => item.unlocked).map((item) => item.id).join(',')

  useEffect(() => {
    const unlocked = unlockedKey ? unlockedKey.split(',') : []
    let seen = null
    try {
      seen = JSON.parse(localStorage.getItem(ACH_KEY))
    } catch (error) {
      seen = null
    }

    const store = (list) => {
      try {
        localStorage.setItem(ACH_KEY, JSON.stringify(list))
      } catch (error) {
        /* ignore */
      }
    }

    if (!Array.isArray(seen)) {
      store(unlocked)
      return
    }

    const fresh = unlocked.filter((id) => !seen.includes(id))
    if (fresh.length === 0) return

    store([...new Set([...seen, ...fresh])])
    fireConfetti({ count: 70 })
    toast(t('ach.unlocked', { title: t(`ach.${fresh[0]}.title`) }))
  }, [unlockedKey])

  return null
}

export default Celebrations