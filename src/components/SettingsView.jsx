import { useState } from 'react'
import { useHealthData } from '../context/HealthDataContext'
import { useLanguage } from '../i18n/LanguageContext'
import { setA11y, useA11y } from '../utils/a11y'
import { setGoalTargets, useGoalTargets } from '../utils/goals'
import { openMonthlyReport } from '../utils/monthlyReport'
import { Icon } from './Icons'
import { useToast } from './Toast'
import { CardHeader, ErrorText } from './Ui'
import FileManager from './FileManager'
import EncryptedBackup from './EncryptedBackup'
import PrivacyPanel from './PrivacyPanel'
import AiChecks from './AiChecks'
import JudgeMode from './JudgeMode'

const pad = (n) => String(n).padStart(2, '0')

function Switch({ checked, onChange, label, description }) {
  return (
    <div className="flex items-center justify-between gap-4 rounded-2xl border border-black/5 bg-gray-50/70 p-4 dark:border-white/10 dark:bg-white/5">
      <div className="min-w-0">
        <p className="text-sm font-semibold text-gray-900 dark:text-white">{label}</p>
        <p className="text-xs text-gray-500 dark:text-gray-400">{description}</p>
      </div>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        aria-label={label}
        onClick={() => onChange(!checked)}
        className="flex h-11 shrink-0 items-center"
      >
        <span className={`relative h-7 w-12 rounded-full transition-colors ${checked ? 'bg-indigo-600' : 'bg-gray-300 dark:bg-gray-600'}`}>
          <span
            className={`absolute left-0.5 top-0.5 h-6 w-6 rounded-full bg-white shadow transition-transform ${
              checked ? 'translate-x-5' : ''
            }`}
          />
        </span>
      </button>
    </div>
  )
}

function SettingsView({ onClose }) {
  const { t, locale } = useLanguage()
  const toast = useToast()
  const health = useHealthData()
  const { waterGoal, setWaterGoal, calorieGoal, setCalorieGoal } = health
  const targets = useGoalTargets()
  const a11y = useA11y()

  const [water, setWater] = useState(String(waterGoal))
  const [calories, setCalories] = useState(String(calorieGoal))
  const [sleep, setSleep] = useState(String(targets.sleep))
  const [exercise, setExercise] = useState(String(targets.exercise))
  const [goalError, setGoalError] = useState('')

  const now = new Date()
  const [month, setMonth] = useState(`${now.getFullYear()}-${pad(now.getMonth() + 1)}`)
  const [includeNotes, setIncludeNotes] = useState(false)
  const [reportError, setReportError] = useState('')

  const saveGoals = () => {
    const w = Number(water)
    const c = Number(calories)
    const s = Number(sleep)
    const x = Number(exercise)

    const valid =
      Number.isInteger(w) && w >= 500 && w <= 10000 &&
      Number.isInteger(c) && c >= 500 && c <= 10000 &&
      Number.isFinite(s) && s >= 4 && s <= 12 &&
      Number.isInteger(x) && x >= 5 && x <= 300

    if (!valid) {
      setGoalError('goals.err')
      return
    }

    setWaterGoal(w)
    setCalorieGoal(c)
    setGoalTargets({ sleep: s, exercise: x })
    setGoalError('')
    toast(t('goals.saved'))
  }

  const openReport = () => {
    const result = openMonthlyReport({ health, month, includeNotes, locale, t })
    setReportError(result === 'blocked' ? 'report.popup' : '')
  }

  const sizes = ['normal', 'large', 'xlarge']

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3">
        <button type="button" onClick={onClose} className="btn-ghost !px-3" aria-label={t('settings.back')}>
          <Icon name="arrowLeft" className="h-5 w-5" />
          <span className="hidden sm:inline">{t('settings.back')}</span>
        </button>
        <h1 className="text-2xl font-extrabold text-gray-900 dark:text-white">{t('settings.title')}</h1>
      </div>

      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-2">
        <div className="card">
          <CardHeader emoji="🎯" title={t('goals.title')} subtitle={t('goals.subtitle')} />
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <label className="block">
              <span className="field-label">{t('goals.water')}</span>
              <input type="number" min="500" max="10000" value={water} onChange={(e) => setWater(e.target.value)} className="field" />
            </label>
            <label className="block">
              <span className="field-label">{t('goals.calories')}</span>
              <input type="number" min="500" max="10000" value={calories} onChange={(e) => setCalories(e.target.value)} className="field" />
            </label>
            <label className="block">
              <span className="field-label">{t('goals.sleep')}</span>
              <input type="number" min="4" max="12" step="0.5" value={sleep} onChange={(e) => setSleep(e.target.value)} className="field" />
            </label>
            <label className="block">
              <span className="field-label">{t('goals.exercise')}</span>
              <input type="number" min="5" max="300" value={exercise} onChange={(e) => setExercise(e.target.value)} className="field" />
            </label>
          </div>
          {goalError && (
            <div className="mt-3">
              <ErrorText>{t(goalError)}</ErrorText>
            </div>
          )}
          <button type="button" onClick={saveGoals} className="btn-primary mt-4 w-full sm:w-auto">
            {t('goals.save')}
          </button>
          <p className="mt-3 text-xs text-gray-500 dark:text-gray-400">{t('goals.note')}</p>
        </div>

        <div className="card">
          <CardHeader emoji="♿" title={t('a11y.title')} subtitle={t('a11y.subtitle')} />

          <p className="field-label">{t('a11y.textSize')}</p>
          <div className="mb-4 grid grid-cols-3 gap-2">
            {sizes.map((size) => (
              <button
                key={size}
                type="button"
                onClick={() => setA11y({ textSize: size })}
                aria-pressed={a11y.textSize === size}
                className={`min-h-[44px] rounded-xl border px-2 text-sm font-semibold ${
                  a11y.textSize === size
                    ? 'border-indigo-600 bg-indigo-600 text-white'
                    : 'border-gray-200 bg-white text-gray-700 hover:bg-gray-50 dark:border-white/10 dark:bg-gray-800 dark:text-gray-200'
                }`}
              >
                {t(`a11y.size.${size}`)}
              </button>
            ))}
          </div>

          <div className="space-y-3">
            <Switch
              checked={a11y.contrast}
              onChange={(value) => setA11y({ contrast: value })}
              label={t('a11y.contrast')}
              description={t('a11y.contrastDesc')}
            />
            <Switch
              checked={a11y.reduceMotion}
              onChange={(value) => setA11y({ reduceMotion: value })}
              label={t('a11y.motion')}
              description={t('a11y.motionDesc')}
            />
          </div>
        </div>
      </div>

      <div className="card">
        <CardHeader emoji="🖨️" title={t('report.section')} subtitle={t('report.sectionSubtitle')} />
        <div className="flex flex-wrap items-end gap-4">
          <label className="block">
            <span className="field-label">{t('report.month')}</span>
            <input
              type="month"
              value={month}
              max={`${now.getFullYear()}-${pad(now.getMonth() + 1)}`}
              onChange={(e) => setMonth(e.target.value)}
              className="field w-48"
            />
          </label>
          <label className="flex min-h-[44px] items-center gap-3 text-sm font-medium text-gray-700 dark:text-gray-200">
            <input
              type="checkbox"
              checked={includeNotes}
              onChange={(e) => setIncludeNotes(e.target.checked)}
              className="h-5 w-5 rounded border-gray-300 accent-indigo-600"
            />
            {t('report.includeNotes')}
          </label>
          <button type="button" onClick={openReport} disabled={!month} className="btn-primary">
            <Icon name="printer" className="h-4 w-4" />
            {t('report.open')}
          </button>
        </div>
        {reportError && (
          <div className="mt-3">
            <ErrorText>{t(reportError)}</ErrorText>
          </div>
        )}
      </div>

      {new URLSearchParams(window.location.search).get('ai-check') === '1' && <AiChecks />}
      <PrivacyPanel />

      <JudgeMode />

      <div>
        <h2 className="mb-1 text-xl font-extrabold text-gray-900 dark:text-white">{t('settings.dataTitle')}</h2>
        <p className="mb-4 text-sm text-gray-500 dark:text-gray-400">{t('settings.dataSubtitle')}</p>
        <div className="space-y-6">
          <FileManager />
          <EncryptedBackup />
        </div>
      </div>
    </div>
  )
}

export default SettingsView