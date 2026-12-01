import { useState } from 'react'
import { useHealthData } from '../context/HealthDataContext'
import { decryptText, encryptText } from '../utils/crypto'

const MAX_FILE_BYTES = 10 * 1024 * 1024

const inputClass =
  'w-full min-h-[44px] px-3 py-2 rounded-lg border border-gray-300 bg-white text-gray-800 dark:border-gray-600 dark:bg-gray-700 dark:text-gray-100'

const buttonClass =
  'min-h-[44px] px-4 rounded-lg font-medium bg-indigo-600 text-white hover:bg-indigo-700 disabled:opacity-60 disabled:cursor-not-allowed transition-colors'

function EncryptedBackup() {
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
      setError('Password must be at least 8 characters.')
      return
    }
    if (exportPassword !== confirmPassword) {
      setError('The two passwords do not match.')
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
      setMessage('Encrypted backup downloaded. Keep the password safe: it cannot be recovered.')
    } catch (err) {
      setError('Encryption failed in this browser.')
    } finally {
      setBusy(false)
    }
  }

  const handleImport = async () => {
    setError('')
    setMessage('')
    if (!file) {
      setError('Choose an encrypted backup file first.')
      return
    }
    if (file.size > MAX_FILE_BYTES) {
      setError('That file is too large to be a backup.')
      return
    }
    if (!importPassword) {
      setError('Enter the backup password.')
      return
    }
    if (!window.confirm('Importing replaces all your current data. Continue?')) return

    setBusy(true)
    try {
      const payload = JSON.parse(await file.text())
      const text = await decryptText(payload, importPassword)
      if (!importData(text)) {
        setError('The file decrypted, but it does not contain valid health data.')
        return
      }
      setImportPassword('')
      setFile(null)
      setMessage('Backup restored.')
    } catch (err) {
      setError('Could not decrypt. Check the password, and that this is an encrypted backup file.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="bg-white dark:bg-gray-800 rounded-lg shadow-lg p-4 sm:p-6">
      <h2 className="text-2xl font-semibold text-gray-800 dark:text-gray-100 mb-2">Encrypted backup</h2>
      <p className="text-gray-600 dark:text-gray-300 mb-6">
        Protect your health data with a password. The file is encrypted in your browser (AES-256), so only someone
        with the password can read it. If you forget the password, the backup cannot be recovered.
      </p>

      <h3 className="text-lg font-semibold text-gray-800 dark:text-gray-100 mb-3">Export</h3>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-3">
        <label className="text-sm text-gray-700 dark:text-gray-300">
          Password (8+ characters)
          <input
            type="password"
            autoComplete="new-password"
            value={exportPassword}
            onChange={(e) => setExportPassword(e.target.value)}
            className={`${inputClass} mt-1`}
          />
        </label>
        <label className="text-sm text-gray-700 dark:text-gray-300">
          Confirm password
          <input
            type="password"
            autoComplete="new-password"
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            className={`${inputClass} mt-1`}
          />
        </label>
      </div>
      <button onClick={handleExport} disabled={busy} className={`${buttonClass} mb-8`}>
        {busy ? 'Please wait…' : 'Download encrypted backup'}
      </button>

      <h3 className="text-lg font-semibold text-gray-800 dark:text-gray-100 mb-3">Import</h3>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-3">
        <label className="text-sm text-gray-700 dark:text-gray-300">
          Backup file
          <input
            type="file"
            accept=".json,application/json"
            onChange={(e) => setFile(e.target.files[0] || null)}
            className="block w-full mt-1 text-sm text-gray-700 dark:text-gray-200"
          />
        </label>
        <label className="text-sm text-gray-700 dark:text-gray-300">
          Backup password
          <input
            type="password"
            autoComplete="off"
            value={importPassword}
            onChange={(e) => setImportPassword(e.target.value)}
            className={`${inputClass} mt-1`}
          />
        </label>
      </div>
      <button onClick={handleImport} disabled={busy} className={buttonClass}>
        {busy ? 'Please wait…' : 'Decrypt and import'}
      </button>

      {error && (
        <p role="alert" className="mt-4 text-sm text-amber-700 dark:text-amber-300">
          {error}
        </p>
      )}
      {message && (
        <p aria-live="polite" className="mt-4 text-sm text-green-700 dark:text-green-300">
          {message}
        </p>
      )}
    </div>
  )
}

export default EncryptedBackup