import { useMemo, useState } from 'react'
import { useHealthData } from '../context/HealthDataContext'
import { useLanguage } from '../i18n/LanguageContext'

const NOTE_MAX = 500

function HistoryView() {
  const { t } = useLanguage()
  const { moodEntries, deleteMoodEntry, updateMoodEntry } = useHealthData()
  const [editingId, setEditingId] = useState(null)
  const [editText, setEditText] = useState('')

  const sortedEntries = useMemo(() => {
    return [...moodEntries].sort((a, b) => b.id - a.id)
  }, [moodEntries])

  const groupedByDate = useMemo(() => {
    const grouped = {}
    sortedEntries.forEach(entry => {
      if (!grouped[entry.date]) {
        grouped[entry.date] = []
      }
      grouped[entry.date].push(entry)
    })
    return grouped
  }, [sortedEntries])

  const startEdit = (entry) => {
    setEditingId(entry.id)
    setEditText(entry.note || '')
  }

  const saveEdit = (id) => {
    updateMoodEntry(id, { note: editText.trim() })
    setEditingId(null)
  }

  return (
    <div className="bg-white dark:bg-gray-800 rounded-lg shadow-lg p-4 sm:p-6">
      <h2 className="text-2xl font-semibold text-gray-800 dark:text-gray-100 mb-6">{t('history.title')}</h2>
      
      {Object.keys(groupedByDate).length === 0 ? (
        <p className="text-gray-500 dark:text-gray-400 text-center py-8">
          {t('history.empty')}
        </p>
      ) : (
        <div className="space-y-6">
          {Object.entries(groupedByDate)
            .sort((a, b) => new Date(b[0]) - new Date(a[0]))
            .map(([date, entries]) => (
              <div key={date} className="border-b border-gray-200 dark:border-gray-700 pb-4 last:border-b-0">
                <h3 className="text-lg font-semibold text-gray-700 dark:text-gray-200 mb-3">{date}</h3>
                <div className="space-y-2">
                  {entries.map((entry) => (
                    <div
                      key={entry.id}
                      className="flex flex-col gap-2 p-3 bg-gray-50 dark:bg-gray-700 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-600 transition-colors"
                    >
                      <div className="flex flex-col gap-2 sm:flex-row sm:justify-between sm:items-center">
                        <div className="flex-1 min-w-0">
                          <span className="font-medium text-gray-800 dark:text-gray-100">
                            {t('history.mood', { mood: entry.mood })}
                          </span>
                          <span className="text-gray-500 dark:text-gray-300 text-sm sm:ml-2 block sm:inline">
                            • {entry.time}
                          </span>
                        </div>
                        <div className="flex gap-1 self-start sm:self-auto">
                          <button
                            onClick={() => startEdit(entry)}
                            className="min-h-[44px] text-indigo-600 hover:text-indigo-800 dark:text-indigo-300 dark:hover:text-indigo-200 font-medium text-sm px-3 py-2 rounded hover:bg-indigo-50 dark:hover:bg-indigo-950/50 transition-colors"
                          >
                            {entry.note ? t('mood.editNote') : t('mood.addNote')}
                          </button>
                          <button
                            onClick={() => {
                              if (window.confirm(t('mood.deleteConfirm'))) {
                                deleteMoodEntry(entry.id)
                              }
                            }}
                            className="min-h-[44px] text-red-500 hover:text-red-700 dark:text-red-400 dark:hover:text-red-300 font-medium text-sm px-3 py-2 rounded hover:bg-red-50 dark:hover:bg-red-950/50 transition-colors"
                            title={t('common.delete')}
                          >
                            {t('common.delete')}
                          </button>
                        </div>
                      </div>

                      {editingId === entry.id ? (
                        <div>
                          <textarea
                            value={editText}
                            onChange={(e) => setEditText(e.target.value)}
                            maxLength={NOTE_MAX}
                            rows={3}
                            aria-label={t('mood.editNoteLabel')}
                            className="w-full px-3 py-2 rounded-lg border border-gray-300 bg-white text-gray-800 dark:border-gray-600 dark:bg-gray-800 dark:text-gray-100"
                          />
                          <div className="flex gap-2 mt-2">
                            <button
                              onClick={() => saveEdit(entry.id)}
                              className="min-h-[44px] px-4 rounded-lg font-medium bg-indigo-600 text-white hover:bg-indigo-700 transition-colors"
                            >
                              Save
                            </button>
                            {t('common.save')}
                            <button
                              onClick={() => setEditingId(null)}
                              className="min-h-[44px] px-4 rounded-lg font-medium border border-gray-300 text-gray-700 hover:bg-gray-100 dark:border-gray-600 dark:text-gray-200 dark:hover:bg-gray-600 transition-colors"
                            >
                              Cancel
                            </button>
                            {t('common.cancel')}
                          </div>
                        </div>
                      ) : (
                        entry.note && (
                          <p className="text-sm text-gray-700 dark:text-gray-200 whitespace-pre-wrap break-words">
                            {entry.note}
                          </p>
                        )
                      )}
                    </div>
                  ))}
                </div>
              </div>
            ))}
        </div>
      )}
    </div>
  )
}

export default HistoryView