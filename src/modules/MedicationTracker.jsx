import { useEffect, useRef, useState } from 'react'
import { useHealthData } from '../context/HealthDataContext'
import { useLanguage } from '../i18n/LanguageContext'
import { getTodayFormatted } from '../utils/helpers'
import { useToast } from '../components/Toast'
import { CardHeader, DeleteButton, EmptyState, EntryRow, ErrorText } from '../components/Ui'

function MedicationTracker() {
  const { t, language } = useLanguage()
  const toast = useToast()
  const { medications, doseLogs, addMedication, deleteMedication, addDoseLog, deleteDoseLog } = useHealthData()
  const [name, setName] = useState('')
  const [dosage, setDosage] = useState('')
  const [times, setTimes] = useState(['08:00'])
  const [error, setError] = useState('')
  const [permission, setPermission] = useState(
    typeof Notification === 'undefined' ? 'unsupported' : Notification.permission
  )
  const notified = useRef(new Set())

  const today = getTodayFormatted()

  const findLog = (medId, time) =>
    doseLogs.find((log) => log.medId === medId && log.date === today && log.scheduledTime === time)

  const totalDoses = medications.reduce((sum, med) => sum + med.times.length, 0)
  const takenDoses = medications.reduce(
    (sum, med) => sum + med.times.filter((time) => findLog(med.id, time)).length,
    0
  )
  const percent = totalDoses ? Math.round((takenDoses / totalDoses) * 100) : 0

  useEffect(() => {
    if (permission !== 'granted') return

    const check = () => {
      const hhmm = new Date().toTimeString().slice(0, 5)
      medications.forEach((med) => {
        med.times.forEach((time) => {
          const key = `${today}-${med.id}-${time}`
          const taken = doseLogs.some(
            (log) => log.medId === med.id && log.date === today && log.scheduledTime === time
          )
          if (time === hhmm && !taken && !notified.current.has(key)) {
            notified.current.add(key)
            new Notification(t('med.notifyTitle', { name: med.name }), {
              body: t('med.notifyBody', { dosage: med.dosage, time }),
            })
          }
        })
      })
    }

    check()
    const timer = setInterval(check, 30000)
    return () => clearInterval(timer)
  }, [permission, medications, doseLogs, today, language])

  const enableReminders = async () => {
    if (typeof Notification === 'undefined') return
    setPermission(await Notification.requestPermission())
  }

  const changeTime = (index, value) => {
    setTimes(times.map((tm, i) => (i === index ? value : tm)))
  }

  const handleSubmit = () => {
    if (!name.trim()) {
      setError('med.errName')
      return
    }
    if (!dosage.trim()) {
      setError('med.errDosage')
      return
    }
    if (times.some((tm) => !tm)) {
      setError('med.errTimes')
      return
    }
    if (new Set(times).size !== times.length) {
      setError('med.errDuplicate')
      return
    }

    addMedication({
      id: Date.now(),
      name: name.trim(),
      dosage: dosage.trim(),
      times: [...times].sort(),
    })
    setName('')
    setDosage('')
    setTimes(['08:00'])
    setError('')
    toast(t('toast.med'))
  }

  const toggleDose = (med, time) => {
    const log = findLog(med.id, time)
    if (log) {
      deleteDoseLog(log.id)
      return
    }
    const now = new Date()
    addDoseLog({
      id: Date.now(),
      medId: med.id,
      date: today,
      scheduledTime: time,
      time: now.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' }),
    })
    toast(t('toast.dose'))
  }

  return (
    <div className="card">
      <CardHeader emoji="💊" title={t('med.title')} />

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-2">
        <div>

      <p className="mb-2 text-xl font-bold text-indigo-700 dark:text-indigo-300">
        {t('med.today', { taken: takenDoses, total: totalDoses })}
      </p>
      <div
        role="progressbar"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={percent}
        className="mb-4 h-3 w-full overflow-hidden rounded-full bg-gray-100 dark:bg-white/10"
      >
        <div
          className="h-full rounded-full bg-gradient-to-r from-indigo-400 to-indigo-600 transition-all duration-500"
          style={{ width: `${percent}%` }}
        />
      </div>

      <div className="mb-6 rounded-2xl border border-black/5 bg-gray-50/70 p-3 dark:border-white/10 dark:bg-white/5">
        <button
          type="button"
          onClick={enableReminders}
          disabled={permission === 'granted' || permission === 'unsupported'}
          className="chip w-full disabled:cursor-not-allowed disabled:opacity-60 sm:w-auto"
        >
          🔔 {t('med.enable')}
        </button>
        <p className="mt-2 text-sm text-gray-600 dark:text-gray-300">{t(`med.perm.${permission}`)}</p>
        <p className="text-xs text-gray-500 dark:text-gray-400">{t('med.note')}</p>
      </div>

      <div className="mb-6 space-y-2">
        {medications.length === 0 ? (
          <EmptyState emoji="💊" text={t('med.none')} />
        ) : (
          medications.map((med) => (
            <EntryRow
              key={med.id}
              icon="💊"
              title={med.name}
              meta={med.dosage}
              actions={
                <DeleteButton
                  onClick={() => {
                    if (window.confirm(t('med.deleteConfirm', { name: med.name }))) {
                      deleteMedication(med.id)
                    }
                  }}
                />
              }
            >
              <div className="mt-3 flex flex-wrap gap-2">
                {med.times.map((time) => {
                  const log = findLog(med.id, time)
                  return (
                    <button
                      key={time}
                      type="button"
                      onClick={() => toggleDose(med, time)}
                      aria-pressed={Boolean(log)}
                      className={`inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border px-3 text-sm font-semibold transition-colors ${
                        log
                          ? 'border-emerald-600 bg-emerald-600 text-white'
                          : 'border-gray-200 bg-white text-gray-700 hover:bg-gray-50 dark:border-white/10 dark:bg-gray-800 dark:text-gray-200 dark:hover:bg-gray-700'
                      }`}
                    >
                      {log ? t('med.taken', { time, takenAt: log.time }) : t('med.markTaken', { time })}
                    </button>
                  )
                })}
              </div>
            </EntryRow>
          ))
        )}
      </div>

        </div>

        <div className="min-w-0">
      <h3 className="mb-3 text-base font-bold text-gray-900 dark:text-white">{t('med.addTitle')}</h3>

      <div className="mb-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
        <input
          type="text"
          maxLength={60}
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder={t('med.name')}
          aria-label={t('med.nameLabel')}
          className="field"
        />
        <input
          type="text"
          maxLength={40}
          value={dosage}
          onChange={(e) => setDosage(e.target.value)}
          placeholder={t('med.dosage')}
          aria-label={t('med.dosageLabel')}
          className="field"
        />
      </div>

      <div className="mb-3 space-y-2">
        {times.map((time, index) => (
          <div key={index} className="flex gap-2">
            <input
              type="time"
              value={time}
              onChange={(e) => changeTime(index, e.target.value)}
              aria-label={t('med.timeLabel', { n: index + 1 })}
              className="field"
            />
            {times.length > 1 && (
              <button
                type="button"
                onClick={() => setTimes(times.filter((_, i) => i !== index))}
                aria-label={t('med.removeTime', { n: index + 1 })}
                className="btn-ghost w-11 shrink-0 !px-0"
              >
                ✕
              </button>
            )}
          </div>
        ))}
        {times.length < 4 && (
          <button
            type="button"
            onClick={() => setTimes([...times, ''])}
            className="min-h-[44px] rounded-xl px-3 text-sm font-semibold text-indigo-600 hover:bg-indigo-50 dark:text-indigo-300 dark:hover:bg-indigo-950/40"
          >
            {t('med.addTime')}
          </button>
        )}
      </div>

      {error && <ErrorText>{t(error)}</ErrorText>}

      <button type="button" onClick={handleSubmit} className="btn-primary w-full">
        {t('med.save')}
      </button>
        </div>
      </div>
    </div>
  )
}

export default MedicationTracker