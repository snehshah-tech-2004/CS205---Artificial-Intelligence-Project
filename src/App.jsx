import { useEffect, useRef, useState } from 'react'
import { onAuthStateChanged } from 'firebase/auth'
import { auth } from './firebase'
import './utils/a11y'
import { LanguageProvider, useLanguage } from './i18n/LanguageContext'
import { HealthDataProvider } from './context/HealthDataContext'
import MoodTracker from './modules/MoodTracker'
import DailyGraph from './components/DailyGraph'
import WeeklyGraph from './components/WeeklyGraph'
import SleepTracker from './modules/SleepTracker'
import SleepWeeklyGraph from './components/SleepWeeklyGraph'
import WaterTracker from './modules/WaterTracker'
import WaterWeeklyGraph from './components/WaterWeeklyGraph'
import ExerciseTracker from './modules/ExerciseTracker'
import ExerciseWeeklyGraph from './components/ExerciseWeeklyGraph'
import MealTracker from './modules/MealTracker'
import MealWeeklyGraph from './components/MealWeeklyGraph'
import MedicationTracker from './modules/MedicationTracker'
import ReminderSettings from './components/ReminderSettings'
import JournalView from './components/JournalView'
import SettingsView from './components/SettingsView'
import AnalyticsView from './components/AnalyticsView'
import Onboarding from './components/Onboarding'
import LoginScreen from './components/LoginScreen'
import CloudSync from './components/CloudSync'
import ThemePicker from './components/ThemePicker'
import LanguagePicker from './components/LanguagePicker'
import MobileSettings from './components/MobileSettings'
import Logo from './components/Logo'
import Sidebar from './components/Sidebar'
import { Icon } from './components/Icons'
import { ToastProvider } from './components/Toast'
import { BreathingProvider } from './components/BreathingContext'
import TodayOverview from './components/TodayOverview'
import QuestsCard from './components/QuestsCard'
import BreatheCard from './components/BreatheCard'
import Celebrations from './components/Celebrations'
import CommandPalette from './components/CommandPalette'

const TABS = [
  { id: 'dashboard', icon: 'dashboard' },
  { id: 'journal', icon: 'journal' },
  { id: 'analytics', icon: 'analytics' },
]
const TAB_IDS = TABS.map((tab) => tab.id)
const NO_SWIPE = 'input, textarea, select, button[role="switch"], .recharts-wrapper, .overflow-x-auto, [data-no-swipe]'

function MainApp({ user }) {
  const { t } = useLanguage()
  const [activeTab, setActiveTab] = useState('dashboard')
  const [returnTab, setReturnTab] = useState('dashboard')
  const [isDark, setIsDark] = useState(() => document.documentElement.classList.contains('dark'))
  const [showTour, setShowTour] = useState(() => !localStorage.getItem('onboardingDone'))
  const swipeStart = useRef(null)
  const inSettings = activeTab === 'settings'
  const pageTitle = inSettings ? t('settings.title') : t(`tab.${activeTab}`)

  useEffect(() => {
    const stored = localStorage.getItem('theme')
    const dark = stored
      ? stored === 'dark'
      : window.matchMedia('(prefers-color-scheme: dark)').matches
    document.documentElement.classList.toggle('dark', dark)
    setIsDark(dark)
  }, [])

  const toggleTheme = () => {
    const next = !isDark
    document.documentElement.classList.toggle('dark', next)
    localStorage.setItem('theme', next ? 'dark' : 'light')
    setIsDark(next)
  }

  const closeTour = () => {
    localStorage.setItem('onboardingDone', 'true')
    setShowTour(false)
  }

  const scrollTop = () => window.scrollTo({ top: 0, behavior: 'smooth' })

  const openSettings = () => {
    if (!inSettings) setReturnTab(activeTab)
    setActiveTab('settings')
    scrollTop()
  }

  const closeSettings = () => {
    setActiveTab(returnTab)
    scrollTop()
  }

  const navigate = (id) => {
    if (id === 'settings') openSettings()
    else {
      setActiveTab(id)
      scrollTop()
    }
  }

  const handleTabKeyDown = (e, index) => {
    const targets = {
      ArrowRight: index + 1,
      ArrowLeft: index - 1,
      Home: 0,
      End: TAB_IDS.length - 1,
    }
    if (!(e.key in targets)) return
    e.preventDefault()
    const next = (targets[e.key] + TAB_IDS.length) % TAB_IDS.length
    setActiveTab(TAB_IDS[next])
    document.getElementById(`tab-${TAB_IDS[next]}`).focus()
  }

  const onTouchStart = (e) => {
    const target = e.target
    if (inSettings || e.touches.length !== 1 || (target.closest && target.closest(NO_SWIPE))) {
      swipeStart.current = null
      return
    }
    swipeStart.current = { x: e.touches[0].clientX, y: e.touches[0].clientY }
  }

  const onTouchEnd = (e) => {
    const start = swipeStart.current
    swipeStart.current = null
    if (!start) return

    const touch = e.changedTouches[0]
    const dx = touch.clientX - start.x
    const dy = touch.clientY - start.y
    if (Math.abs(dx) < 80 || Math.abs(dy) > 60 || Math.abs(dx) < Math.abs(dy) * 1.5) return

    const next = TAB_IDS.indexOf(activeTab) + (dx < 0 ? 1 : -1)
    if (next >= 0 && next < TAB_IDS.length) navigate(TAB_IDS[next])
  }

  return (
    <HealthDataProvider>
      <ToastProvider>
        <BreathingProvider>
          <div className="min-h-screen lg:flex">
            <a
              href="#main"
              className="sr-only focus:not-sr-only focus:absolute focus:top-2 focus:left-2 focus:z-50 focus:rounded-lg focus:bg-white focus:px-4 focus:py-2 focus:text-gray-800 dark:focus:bg-gray-800 dark:focus:text-gray-100"
            >
              {t('app.skip')}
            </a>

            {showTour && <Onboarding onClose={closeTour} />}

            <Celebrations />
            <CommandPalette
              onNavigate={navigate}
              isDark={isDark}
              onToggleDark={toggleTheme}
              onTour={() => setShowTour(true)}
            />

            <Sidebar tabs={TABS} activeTab={activeTab} onNavigate={navigate} />

            <div className="min-w-0 flex-1">
              <header className="sticky top-0 z-40 border-b border-black/5 bg-white/70 backdrop-blur-xl dark:border-white/10 dark:bg-gray-900/70">
                <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-3 px-4">
                  <div className="flex min-w-0 items-center gap-3 lg:hidden">
                    <Logo className="h-10 w-10 shrink-0" />
                    <div className="min-w-0">
                      <h1 className="truncate text-base font-extrabold tracking-tight text-gray-900 dark:text-white sm:text-lg">
                        {t('app.title')}
                      </h1>
                      <p className="hidden truncate text-xs text-gray-500 dark:text-gray-400 md:block">
                        {t('app.subtitle')}
                      </p>
                    </div>
                  </div>
                  <h1 className="hidden truncate text-xl font-extrabold tracking-tight text-gray-900 dark:text-white lg:block">
                    {pageTitle}
                  </h1>

                  <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
                    <div className="hidden items-center gap-2 sm:flex">
                      <LanguagePicker />
                      <ThemePicker />
                      <button
                        type="button"
                        onClick={() => setShowTour(true)}
                        aria-label={t('header.tour')}
                        title={t('header.tour')}
                        className="icon-btn"
                      >
                        <Icon name="help" className="h-5 w-5" />
                      </button>
                      <button
                        type="button"
                        onClick={toggleTheme}
                        aria-pressed={isDark}
                        aria-label={isDark ? t('header.lightMode') : t('header.darkMode')}
                        title={isDark ? t('header.lightMode') : t('header.darkMode')}
                        className="icon-btn"
                      >
                        <Icon name={isDark ? 'sun' : 'moon'} className="h-5 w-5" />
                      </button>
                    </div>
                    <button
                      type="button"
                      onClick={openSettings}
                      aria-label={t('settings.open')}
                      title={t('settings.open')}
                      aria-pressed={inSettings}
                      className={`icon-btn lg:hidden ${inSettings ? '!bg-indigo-600 !text-white' : ''}`}
                    >
                      <Icon name="settings" className="h-5 w-5" />
                    </button>
                    <CloudSync user={user}>
                      <MobileSettings
                        isDark={isDark}
                        onToggleDark={toggleTheme}
                        onTour={() => setShowTour(true)}
                      />
                    </CloudSync>
                  </div>
                </div>
              </header>

              <div className="mx-auto max-w-6xl px-4">
                <nav className="hidden pt-6 sm:block lg:hidden" aria-label={t('nav.main')}>
                  <div
                    role="tablist"
                    aria-label={t('nav.sections')}
                    className="inline-flex rounded-2xl border border-black/5 bg-white/70 p-1 shadow-soft backdrop-blur dark:border-white/10 dark:bg-gray-800/70"
                  >
                    {TABS.map((tab, index) => (
                      <button
                        key={tab.id}
                        id={`tab-${tab.id}`}
                        role="tab"
                        aria-selected={activeTab === tab.id}
                        aria-controls="panel"
                        tabIndex={activeTab === tab.id || (inSettings && index === 0) ? 0 : -1}
                        onClick={() => navigate(tab.id)}
                        onKeyDown={(e) => handleTabKeyDown(e, index)}
                        className={`flex min-h-[44px] items-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold ${
                          activeTab === tab.id
                            ? 'bg-indigo-600 text-white'
                            : 'text-gray-600 hover:bg-black/5 dark:text-gray-300 dark:hover:bg-white/10'
                        }`}
                      >
                        <Icon name={tab.icon} className="h-4 w-4" />
                        {t(`tab.${tab.id}`)}
                      </button>
                    ))}
                  </div>
                </nav>

                <main
                  id="main"
                  tabIndex={-1}
                  className="pb-28 pt-6 sm:pb-12"
                  onTouchStart={onTouchStart}
                  onTouchEnd={onTouchEnd}
                >
                  <div
                    id="panel"
                    role="tabpanel"
                    aria-labelledby={inSettings ? undefined : `tab-${activeTab}`}
                    aria-label={inSettings ? t('settings.title') : undefined}
                  >
                    <div key={activeTab} className="animate-fade-up">
                      {activeTab === 'dashboard' && (
                        <div className="space-y-6">
                          <TodayOverview user={user} />
                          <QuestsCard />
                          <BreatheCard />
                          <div className="grid grid-cols-1 items-stretch gap-6 lg:grid-cols-2">
                            <MoodTracker />
                            <div className="flex flex-col gap-6">
                              <DailyGraph />
                              <WeeklyGraph />
                            </div>

                            <SleepTracker />
                            <SleepWeeklyGraph />

                            <WaterTracker />
                            <WaterWeeklyGraph />

                            <ExerciseTracker />
                            <ExerciseWeeklyGraph />

                            <MealTracker />
                            <MealWeeklyGraph />

                            <div className="lg:col-span-2">
                              <ReminderSettings />
                            </div>
                            <div className="lg:col-span-2">
                              <MedicationTracker />
                            </div>
                          </div>
                        </div>
                      )}

                      {activeTab === 'journal' && <JournalView />}

                      {activeTab === 'analytics' && <AnalyticsView />}

                      {inSettings && <SettingsView onClose={closeSettings} />}
                    </div>
                  </div>
                </main>
              </div>
            </div>

            <nav
              aria-label={t('nav.main')}
              className="fixed inset-x-0 bottom-0 z-40 border-t border-black/5 bg-white/85 backdrop-blur-xl sm:hidden dark:border-white/10 dark:bg-gray-900/85"
              style={{ paddingBottom: 'env(safe-area-inset-bottom)' }}
            >
              <div className="mx-auto grid max-w-md grid-cols-3 px-2 py-1.5">
                {TABS.map((tab) => {
                  const active = activeTab === tab.id
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => navigate(tab.id)}
                      aria-current={active ? 'page' : undefined}
                      className={`flex min-h-[52px] flex-col items-center justify-center gap-0.5 rounded-xl text-[11px] font-semibold ${
                        active ? 'text-indigo-600 dark:text-indigo-300' : 'text-gray-500 dark:text-gray-400'
                      }`}
                    >
                      <span
                        className={`flex h-7 w-12 items-center justify-center rounded-full ${
                          active ? 'bg-indigo-100 dark:bg-indigo-950' : ''
                        }`}
                      >
                        <Icon name={tab.icon} className="h-5 w-5" />
                      </span>
                      <span className="max-w-full truncate px-1">{t(`tab.${tab.id}`)}</span>
                    </button>
                  )
                })}
              </div>
            </nav>
          </div>
        </BreathingProvider>
      </ToastProvider>
    </HealthDataProvider>
  )
}

function AppRoot() {
  const { t } = useLanguage()
  const [user, setUser] = useState(undefined)

  useEffect(() => onAuthStateChanged(auth, setUser), [])

  if (user === undefined) {
    return (
      <div className="min-h-screen flex items-center justify-center text-gray-600 dark:text-gray-300">
        {t('app.loading')}
      </div>
    )
  }

  if (user === null) return <LoginScreen />

  return <MainApp key={user.uid} user={user} />
}

function App() {
  return (
    <LanguageProvider>
      <AppRoot />
    </LanguageProvider>
  )
}

export default App