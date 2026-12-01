import { useEffect, useState } from 'react'
import { onAuthStateChanged } from 'firebase/auth'
import { auth } from './firebase'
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
import HistoryView from './components/HistoryView'
import FileManager from './components/FileManager'
import AnalyticsView from './components/AnalyticsView'
import Onboarding from './components/Onboarding'
import LoginScreen from './components/LoginScreen'
import CloudSync from './components/CloudSync'
import EncryptedBackup from './components/EncryptedBackup'
import ThemePicker from './components/ThemePicker'

const TABS = [
  { id: 'dashboard', label: 'Dashboard' },
  { id: 'history', label: 'History' },
  { id: 'analytics', label: 'Analytics' },
  { id: 'data', label: 'Data Management' },
]

const headerButtonClass =
  'min-h-[44px] px-4 py-2 rounded-lg border border-gray-300 bg-white text-gray-800 font-medium hover:bg-gray-100 dark:border-gray-600 dark:bg-gray-800 dark:text-gray-100 dark:hover:bg-gray-700'

function MainApp({ user }) {
  const [activeTab, setActiveTab] = useState('dashboard')
  const [isDark, setIsDark] = useState(() => document.documentElement.classList.contains('dark'))
  const [showTour, setShowTour] = useState(() => !localStorage.getItem('onboardingDone'))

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

  const handleTabKeyDown = (e, index) => {
    const targets = {
      ArrowRight: index + 1,
      ArrowLeft: index - 1,
      Home: 0,
      End: TABS.length - 1,
    }
    if (!(e.key in targets)) return
    e.preventDefault()
    const next = (targets[e.key] + TABS.length) % TABS.length
    setActiveTab(TABS[next].id)
    document.getElementById(`tab-${TABS[next].id}`).focus()
  }

  return (
    <HealthDataProvider>
      <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 dark:from-gray-900 dark:to-slate-900">
        <a
          href="#main"
          className="sr-only focus:not-sr-only focus:absolute focus:top-2 focus:left-2 focus:z-50 focus:rounded-lg focus:bg-white focus:px-4 focus:py-2 focus:text-gray-800 dark:focus:bg-gray-800 dark:focus:text-gray-100"
        >
          Skip to content
        </a>

        {showTour && <Onboarding onClose={closeTour} />}

        <div className="container mx-auto px-4 py-6 sm:py-8 max-w-7xl">
          <header className="mb-4 flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
            <div>
              <h1 className="text-3xl sm:text-4xl font-bold text-gray-800 dark:text-gray-100 mb-2">
                Mood Tracking App
              </h1>
              <p className="text-gray-600 dark:text-gray-300">
                Track how you feel over time with a simple 1–5 mood scale
              </p>
            </div>
            <div className="flex flex-wrap gap-2 self-start">
              <ThemePicker />
              <button type="button" onClick={() => setShowTour(true)} className={headerButtonClass}>
                Take a tour
              </button>
              <button
                type="button"
                onClick={toggleTheme}
                aria-pressed={isDark}
                className={headerButtonClass}
              >
                {isDark ? 'Light mode' : 'Dark mode'}
              </button>
            </div>
          </header>

          <CloudSync user={user} />

          <div className="mb-6 border-b border-gray-200 dark:border-gray-700">
            <nav className="flex flex-wrap gap-x-4 sm:gap-x-8" aria-label="Main sections">
              <div role="tablist" aria-label="Sections" className="flex flex-wrap gap-x-4 sm:gap-x-8">
                {TABS.map((tab, index) => (
                  <button
                    key={tab.id}
                    id={`tab-${tab.id}`}
                    role="tab"
                    aria-selected={activeTab === tab.id}
                    aria-controls="panel"
                    tabIndex={activeTab === tab.id ? 0 : -1}
                    onClick={() => setActiveTab(tab.id)}
                    onKeyDown={(e) => handleTabKeyDown(e, index)}
                    className={`min-h-[44px] py-3 px-1 border-b-2 font-medium text-sm ${
                      activeTab === tab.id
                        ? 'border-indigo-500 text-indigo-600 dark:border-indigo-400 dark:text-indigo-300'
                        : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300 dark:text-gray-400 dark:hover:text-gray-200 dark:hover:border-gray-600'
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>
            </nav>
          </div>

          <main id="main" tabIndex={-1}>
            <div id="panel" role="tabpanel" aria-labelledby={`tab-${activeTab}`}>
              {activeTab === 'dashboard' && (
                <div className="space-y-6">
                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                    <MoodTracker />
                    <DailyGraph />
                    <WeeklyGraph />
                    <SleepTracker />
                    <SleepWeeklyGraph />
                    <WaterTracker />
                    <WaterWeeklyGraph />
                    <ExerciseTracker />
                    <ExerciseWeeklyGraph />
                    <MealTracker />
                    <MealWeeklyGraph />
                    <MedicationTracker />
                    <ReminderSettings />
                  </div>
                </div>
              )}

              {activeTab === 'history' && <HistoryView />}

              {activeTab === 'analytics' && <AnalyticsView />}

              {activeTab === 'data' && (
                <div className="space-y-6">
                  <FileManager />
                  <EncryptedBackup />
                </div>
              )}
            </div>
          </main>
        </div>
      </div>
    </HealthDataProvider>
  )
}

function App() {
  const [user, setUser] = useState(undefined)

  useEffect(() => onAuthStateChanged(auth, setUser), [])

  if (user === undefined) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-blue-50 to-indigo-100 dark:from-gray-900 dark:to-slate-900 text-gray-600 dark:text-gray-300">
        Loading…
      </div>
    )
  }

  if (user === null) return <LoginScreen />

  return <MainApp key={user.uid} user={user} />
}

export default App