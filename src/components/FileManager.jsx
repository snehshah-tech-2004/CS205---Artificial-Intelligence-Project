import { useState, useRef, useEffect } from 'react'
import { useHealthData } from '../context/HealthDataContext'
import { useLanguage } from '../i18n/LanguageContext'
import { CardHeader } from './Ui'

function Section({ emoji, title, intro, children }) {
  return (
    <section className="min-w-0 rounded-2xl border border-black/5 bg-gray-50/70 p-4 dark:border-white/10 dark:bg-white/5 sm:p-5">
      <h3 className="flex items-center gap-2 text-base font-bold text-gray-900 dark:text-white">
        <span aria-hidden="true">{emoji}</span>
        {title}
      </h3>
      {intro && <p className="mb-4 mt-1 text-sm text-gray-500 dark:text-gray-400">{intro}</p>}
      {!intro && <div className="mb-3" />}
      {children}
    </section>
  )
}

function FileManager() {
  const { t } = useLanguage()
  const { exportData, importData, setupFileHandle, loadFromFile, fileHandle, fileStatus } = useHealthData()
  const [importText, setImportText] = useState('')
  const [importError, setImportError] = useState('')
  const [importSuccess, setImportSuccess] = useState(false)
  const fileInputRef = useRef(null)

  useEffect(() => {
    if (fileStatus === 'saved') {
      setTimeout(() => setImportSuccess(false), 2000)
    }
  }, [fileStatus])

  const handleExport = () => {
    const data = exportData()
    const blob = new Blob([data], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `health-tracking-data-${new Date().toISOString().split('T')[0]}.json`
    document.body.appendChild(a)
    a.click()
    document.body.removeChild(a)
    URL.revokeObjectURL(url)
  }

  const handleFileSelect = (e) => {
    const file = e.target.files[0]
    if (file) {
      const reader = new FileReader()
      reader.onload = (event) => {
        const content = event.target.result
        setImportText(content)
        handleImport(content)
      }
      reader.readAsText(file)
    }
  }

  const handleImport = (jsonString = importText) => {
    setImportError('')
    setImportSuccess(false)

    if (!jsonString.trim()) {
      setImportError(t('file.errEmpty'))
      return
    }

    const success = importData(jsonString)
    if (success) {
      setImportSuccess(true)
      setImportText('')
      setTimeout(() => setImportSuccess(false), 3000)
    } else {
      setImportError(t('file.errInvalid'))
    }
  }

  const handleClear = () => {
    if (window.confirm(t('file.clearConfirm'))) {
      importData(JSON.stringify({ moodEntries: [] }))
      setImportText('')
      setImportSuccess(true)
      setTimeout(() => setImportSuccess(false), 3000)
    }
  }

  return (
    <div className="card">
      <CardHeader emoji="🗂️" title={t('tab.data')} />

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <Section emoji="💾" title={t('file.autoTitle')} intro={t('file.autoIntro')}>
          {fileHandle ? (
            <div className="mb-3 rounded-xl bg-emerald-50 p-3 text-sm text-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-300">
              <p>
                <strong>{t('file.autoOn')}</strong> {fileHandle.name || t('file.fileSelected')}
              </p>
              {fileStatus === 'saving' && <p className="mt-1 text-xs">{t('file.saving')}</p>}
              {fileStatus === 'saved' && <p className="mt-1 text-xs">{t('file.saved')}</p>}
              {fileStatus === 'error' && <p className="mt-1 text-xs text-red-600 dark:text-red-300">{t('file.saveError')}</p>}
            </div>
          ) : (
            <div className="mb-3 rounded-xl bg-sky-50 p-3 text-sm text-sky-800 dark:bg-sky-950/40 dark:text-sky-300">
              {t('file.autoOff')}
            </div>
          )}
          <div className="flex flex-col gap-2 sm:flex-row">
            <button
              type="button"
              onClick={async () => {
                const success = await setupFileHandle()
                if (success) {
                  setImportSuccess(true)
                  setTimeout(() => setImportSuccess(false), 3000)
                }
              }}
              className="btn-primary flex-1"
            >
              {fileHandle ? t('file.change') : t('file.setup')}
            </button>
            <button
              type="button"
              onClick={async () => {
                const success = await loadFromFile()
                if (success) {
                  setImportSuccess(true)
                  setTimeout(() => setImportSuccess(false), 3000)
                }
              }}
              className="btn-ghost flex-1"
            >
              {t('file.load')}
            </button>
          </div>
        </Section>

        <Section emoji="⬇️" title={t('file.exportTitle')} intro={t('file.exportIntro')}>
          <button type="button" onClick={handleExport} className="btn-primary w-full">
            {t('file.exportBtn')}
          </button>

          <h4 className="mb-2 mt-5 text-sm font-bold text-gray-900 dark:text-white">{t('file.formatTitle')}</h4>
          <p className="mb-2 text-xs text-gray-500 dark:text-gray-400">{t('file.formatIntro')}</p>
          <pre className="max-w-full overflow-x-auto rounded-xl bg-gray-900 p-3 text-xs text-gray-100">
{`{
  "moodEntries": [
    {
      "id": 1234567890,
      "mood": 4,
      "timestamp": "2024-01-15T12:00:00.000Z",
      "time": "12:00 PM",
      "date": "1/15/2024"
    }
  ]
}`}
          </pre>
        </Section>

        <div className="min-w-0 lg:col-span-2">
          <Section emoji="⬆️" title={t('file.importTitle')} intro={t('file.importIntro')}>
            <input
              type="file"
              ref={fileInputRef}
              onChange={handleFileSelect}
              accept=".json"
              className="hidden"
            />
            <button type="button" onClick={() => fileInputRef.current?.click()} className="btn-ghost mb-4 w-full sm:w-auto">
              {t('file.selectFile')}
            </button>

            <label htmlFor="importText" className="field-label">
              {t('file.pasteLabel')}
            </label>
            <textarea
              id="importText"
              value={importText}
              onChange={(e) => setImportText(e.target.value)}
              placeholder='{"moodEntries": [...] }'
              className="field mb-4 font-mono text-sm"
              rows="6"
            />

            <div className="flex flex-col gap-2 sm:flex-row">
              <button type="button" onClick={() => handleImport()} className="btn-primary flex-1">
                {t('file.importTitle')}
              </button>
              <button
                type="button"
                onClick={handleClear}
                className="inline-flex min-h-[44px] flex-1 items-center justify-center rounded-xl bg-red-600 px-4 py-2.5 font-semibold text-white hover:bg-red-700"
              >
                {t('file.clear')}
              </button>
            </div>

            {importError && (
              <p role="alert" className="mt-3 rounded-xl bg-red-50 px-3 py-2 text-sm text-red-700 dark:bg-red-950/40 dark:text-red-300">
                {importError}
              </p>
            )}
            {importSuccess && (
              <p className="mt-3 rounded-xl bg-emerald-50 px-3 py-2 text-sm text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300">
                {t('file.success')}
              </p>
            )}
          </Section>
        </div>
      </div>
    </div>
  )
}

export default FileManager