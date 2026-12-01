import { useState, useRef, useEffect } from 'react'
import { useHealthData } from '../context/HealthDataContext'
import { useLanguage } from '../i18n/LanguageContext'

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
    <div className="bg-white dark:bg-gray-800 rounded-lg shadow-lg p-4 sm:p-6">
      <h2 className="text-2xl font-semibold text-gray-800 dark:text-gray-100 mb-4">
        {t('tab.data')}
      </h2>

      <div className="space-y-4">
        <div>
          <h3 className="text-lg font-medium text-gray-700 dark:text-gray-200 mb-2">{t('file.autoTitle')}</h3>
          <p className="text-sm text-gray-600 dark:text-gray-300 mb-3">
            {t('file.autoIntro')}
          </p>
          {fileHandle ? (
            <div className="mb-3 p-3 bg-green-50 border border-green-200 rounded-lg dark:bg-green-950/40 dark:border-green-800">
              <p className="text-sm text-green-700 dark:text-green-300">
                <strong>{t('file.autoOn')}</strong> {fileHandle.name || t('file.fileSelected')}
              </p>
              {fileStatus === 'saving' && (
                <p className="text-xs text-green-600 dark:text-green-300 mt-1">{t('file.saving')}</p>
              )}
              {fileStatus === 'saved' && (
                <p className="text-xs text-green-600 dark:text-green-300 mt-1">{t('file.saved')}</p>
              )}
              {fileStatus === 'error' && (
                <p className="text-xs text-red-600 dark:text-red-300 mt-1">{t('file.saveError')}</p>
              )}
            </div>
          ) : (
            <div className="mb-3 p-3 bg-blue-50 border border-blue-200 rounded-lg dark:bg-blue-950/40 dark:border-blue-800">
              <p className="text-sm text-blue-700 dark:text-blue-300">
                {t('file.autoOff')}
              </p>
            </div>
          )}
          <div className="flex flex-col sm:flex-row gap-2">
            <button
              onClick={async () => {
                const success = await setupFileHandle()
                if (success) {
                  setImportSuccess(true)
                  setTimeout(() => setImportSuccess(false), 3000)
                }
              }}
              className="flex-1 min-h-[44px] bg-indigo-600 text-white py-3 px-4 rounded-lg hover:bg-indigo-700 transition-colors font-medium"
            >
              {fileHandle ? t('file.change') : t('file.setup')}
            </button>
            <button
              onClick={async () => {
                const success = await loadFromFile()
                if (success) {
                  setImportSuccess(true)
                  setTimeout(() => setImportSuccess(false), 3000)
                }
              }}
              className="flex-1 min-h-[44px] bg-blue-600 text-white py-3 px-4 rounded-lg hover:bg-blue-700 transition-colors font-medium"
            >
              {t('file.load')}
            </button>
          </div>
        </div>

        <div className="border-t border-gray-200 dark:border-gray-700 pt-4">
          <h3 className="text-lg font-medium text-gray-700 dark:text-gray-200 mb-2">{t('file.exportTitle')}</h3>
          <p className="text-sm text-gray-600 dark:text-gray-300 mb-3">
            {t('file.exportIntro')}
          </p>
          <button
            onClick={handleExport}
            className="w-full min-h-[44px] bg-indigo-600 text-white py-3 px-4 rounded-lg hover:bg-indigo-700 transition-colors font-medium"
          >
            {t('file.exportBtn')}
          </button>
        </div>

        <div className="border-t border-gray-200 dark:border-gray-700 pt-4">
          <h3 className="text-lg font-medium text-gray-700 dark:text-gray-200 mb-2">{t('file.importTitle')}</h3>
          <p className="text-sm text-gray-600 dark:text-gray-300 mb-3">
            {t('file.importIntro')}
          </p>
          
          <div className="mb-3">
            <input
              type="file"
              ref={fileInputRef}
              onChange={handleFileSelect}
              accept=".json"
              className="hidden"
            />
            <button
              onClick={() => fileInputRef.current?.click()}
              className="w-full min-h-[44px] bg-gray-600 text-white py-3 px-4 rounded-lg hover:bg-gray-700 dark:bg-gray-600 dark:hover:bg-gray-500 transition-colors font-medium mb-2"
            >
              {t('file.selectFile')}
            </button>
          </div>

          <div className="mb-3">
            <label htmlFor="importText" className="block text-sm font-medium text-gray-700 dark:text-gray-200 mb-1">
              {t('file.pasteLabel')}
            </label>
            <textarea
              id="importText"
              value={importText}
              onChange={(e) => setImportText(e.target.value)}
              placeholder='{"moodEntries": [...] }'
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent font-mono text-sm bg-white text-gray-800 dark:bg-gray-900 dark:text-gray-100 dark:border-gray-600 placeholder:text-gray-400 dark:placeholder:text-gray-500"
              rows="8"
            />
          </div>

          <div className="flex flex-col sm:flex-row gap-2">
            <button
              onClick={() => handleImport()}
              className="flex-1 min-h-[44px] bg-green-600 text-white py-3 px-4 rounded-lg hover:bg-green-700 transition-colors font-medium"
            >
              {t('file.importTitle')}
            </button>
            <button
              onClick={handleClear}
              className="flex-1 min-h-[44px] bg-red-600 text-white py-3 px-4 rounded-lg hover:bg-red-700 transition-colors font-medium"
            >
              {t('file.clear')}
            </button>
          </div>

          {importError && (
            <div className="mt-2 p-3 bg-red-50 border border-red-200 rounded-lg dark:bg-red-950/40 dark:border-red-800">
              <p className="text-sm text-red-600 dark:text-red-300">{importError}</p>
            </div>
          )}

          {importSuccess && (
            <div className="mt-2 p-3 bg-green-50 border border-green-200 rounded-lg dark:bg-green-950/40 dark:border-green-800">
              <p className="text-sm text-green-600 dark:text-green-300">{t('file.success')}</p>
            </div>
          )}
        </div>

        <div className="border-t border-gray-200 dark:border-gray-700 pt-4">
          <h3 className="text-lg font-medium text-gray-700 dark:text-gray-200 mb-2">{t('file.formatTitle')}</h3>
          <p className="text-xs text-gray-600 dark:text-gray-300 mb-2">
            {t('file.formatIntro')}
          </p>
          <pre className="bg-gray-50 dark:bg-gray-900 text-gray-800 dark:text-gray-200 p-3 rounded text-xs overflow-x-auto">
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
        </div>
      </div>
    </div>
  )
}

export default FileManager