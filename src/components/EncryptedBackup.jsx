import { useState } from 'react'
import { useHealthData } from '../context/HealthDataContext'
import { useLanguage } from '../i18n/LanguageContext'
import { decryptText, encryptText } from '../utils/crypto'
import { CardHeader } from './Ui'

const MAX_FILE_BYTES = 10 * 1024 * 1024

function EncryptedBackup() {
  const { t } = useLanguage()
  const { exportData, importData } = useHealthData()
  const [exportPassword, setExportPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [importPassword, setImportPassword] = useState('')
  const [file, setFile] = useState(null)
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')
  const [busy, setBusy] = useState(false)

  const handleExport = async () => {
    setError('')
    setMessage('')
    if (exportPassword.length < 8) {
      setError(t('backup.errShort'))
      return
    }
    if (exportPassword !== confirmPassword) {
      setError(t('backup.errMatch'))
      return
    }

    setBusy(true)
    try {
      const payload = await encryptText(exportData(), exportPassword)
      const blob = new Blob([JSON.stringify(payload)], { type: 'application/json' })
      const url = URL.createObjectURL(blob)
      const link = document.createElement('a')
      link.href = url
      link.download = `health-backup-${new Date().toISOString().slice(0, 10)}.encrypted.json`
      link.click()
      URL.revokeObjectURL(url)
      setExportPassword('')
      setConfirmPassword('')
      setMessage(t('backup.exported'))
    } catch (err) {
      setError(t('backup.errEncrypt'))
    } finally {
      setBusy(false)
    }
  }

  const handleImport = async () => {
    setError('')
    setMessage('')
    if (!file) {
      setError(t('backup.errNoFile'))
      return
    }
    if (file.size > MAX_FILE_BYTES) {
      setError(t('backup.errTooLarge'))
      return
    }
    if (!importPassword) {
      setError(t('backup.errNoPassword'))
      return
    }
    if (!window.confirm(t('backup.importConfirm'))) return

    setBusy(true)
    try {
      const payload = JSON.parse(await file.text())
      const text = await decryptText(payload, importPassword)
      if (!importData(text)) {
        setError(t('backup.errInvalid'))
        return
      }
      setImportPassword('')
      setFile(null)
      setMessage(t('backup.restored'))
    } catch (err) {
      setError(t('backup.errDecrypt'))
    } finally {
      setBusy(false)
    }
  }

  const panel =
    'min-w-0 rounded-2xl border border-black/5 bg-gray-50/70 p-4 dark:border-white/10 dark:bg-white/5 sm:p-5'

  return (
    <div className="card">
      <CardHeader emoji="🔐" title={t('backup.title')} subtitle={t('backup.intro')} />

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <section className={panel}>
          <h3 className="mb-4 flex items-center gap-2 text-base font-bold text-gray-900 dark:text-white">
            <span aria-hidden="true">⬇️</span>
            {t('backup.exportTitle')}
          </h3>
          <div className="mb-4 space-y-3">
            <label className="block">
              <span className="field-label">{t('backup.password')}</span>
              <input
                type="password"
                autoComplete="new-password"
                value={exportPassword}
                onChange={(e) => setExportPassword(e.target.value)}
                className="field"
              />
            </label>
            <label className="block">
              <span className="field-label">{t('backup.confirm')}</span>
              <input
                type="password"
                autoComplete="new-password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                className="field"
              />
            </label>
          </div>
          <button type="button" onClick={handleExport} disabled={busy} className="btn-primary w-full">
            {busy ? t('backup.wait') : t('backup.download')}
          </button>
        </section>

        <section className={panel}>
          <h3 className="mb-4 flex items-center gap-2 text-base font-bold text-gray-900 dark:text-white">
            <span aria-hidden="true">⬆️</span>
            {t('backup.importTitle')}
          </h3>
          <div className="mb-4 space-y-3">
            <label className="block">
              <span className="field-label">{t('backup.file')}</span>
              <input
                type="file"
                accept=".json,application/json"
                onChange={(e) => setFile(e.target.files[0] || null)}
                className="block w-full text-sm text-gray-700 file:mr-3 file:min-h-[44px] file:cursor-pointer file:rounded-xl file:border-0 file:bg-indigo-50 file:px-4 file:text-sm file:font-semibold file:text-indigo-700 hover:file:bg-indigo-100 dark:text-gray-200 dark:file:bg-indigo-950/60 dark:file:text-indigo-200"
              />
            </label>
            <label className="block">
              <span className="field-label">{t('backup.importPassword')}</span>
              <input
                type="password"
                autoComplete="off"
                value={importPassword}
                onChange={(e) => setImportPassword(e.target.value)}
                className="field"
              />
            </label>
          </div>
          <button type="button" onClick={handleImport} disabled={busy} className="btn-primary w-full">
            {busy ? t('backup.wait') : t('backup.decrypt')}
          </button>
        </section>
      </div>

      {error && (
        <p role="alert" className="mt-4 rounded-xl bg-amber-50 px-3 py-2 text-sm text-amber-800 dark:bg-amber-950/30 dark:text-amber-200">
          {error}
        </p>
      )}
      {message && (
        <p aria-live="polite" className="mt-4 rounded-xl bg-emerald-50 px-3 py-2 text-sm text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300">
          {message}
        </p>
      )}
    </div>
  )
}

export default EncryptedBackup