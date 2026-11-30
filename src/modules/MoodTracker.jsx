import { useState } from 'react'
import { useHealthData } from '../context/HealthDataContext'
import { getTodayFormatted } from '../utils/helpers'

const MOOD_LABELS = {
  1: 'Very Low',
  2: 'Low',
  3: 'Neutral',
  4: 'Good',
  5: 'Excellent',
}

const NOTE_MAX = 500

const noteInputClass =
  'w-full px-3 py-2 rounded-lg border border-gray-300 bg-white text-gray-800 dark:border-gray-600 dark:bg-gray-700 dark:text-gray-100'

function MoodTracker() {
  const { moodEntries, addMoodEntry, deleteMoodEntry, updateMoodEntry } = useHealthData()
  const [selectedMood, setSelectedMood] = useState(null)
  const [note, setNote] = useState('')
  const [editingId, setEditingId] = useState(null)
  const [editText, setEditText] = useState('')

  const handleSelectMood = (mood) => {
    setSelectedMood(mood)
  }

  const handleSubmit = () => {
    if (!selectedMood) return

    const now = new Date()

    const newEntry = {
      id: Date.now(),
      mood: selectedMood,
      note: note.trim(),
      timestamp: now.toISOString(),
      date: getTodayFormatted(),
      time: now.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' }),
    }

    addMoodEntry(newEntry)
    setSelectedMood(null)
    setNote('')
  }

  const startEdit = (entry) => {
    setEditingId(entry.id)
    setEditText(entry.note || '')
  }

  const saveEdit = (id) => {
    updateMoodEntry(id, { note: editText.trim() })
    setEditingId(null)
  }

  const latestEntry = moodEntries.length > 0
    ? [...moodEntries].sort((a, b) => b.id - a.id)[0]
    : null

  return (
    <div className="bg-white dark:bg-gray-800 rounded-lg shadow-lg p-4 sm:p-6">
      <h2 className="text-2xl font-semibold text-gray-800 dark:text-gray-100 mb-4">
        Mood Tracker
      </h2>
      <p className="text-gray-600 dark:text-gray-300 mb-4">
        Select how you&apos;re feeling and then submit. Date and time are recorded automatically.
      </p>

      <div className="grid grid-cols-5 gap-1 sm:gap-2 mb-4">
        {[1, 2, 3, 4, 5].map((mood) => (
          <button
            key={mood}
            onClick={() => handleSelectMood(mood)}
            className={`min-h-[44px] py-2 px-0.5 sm:px-1 rounded-lg font-semibold border transition-colors ${
              selectedMood === mood
                ? 'bg-indigo-600 text-white border-indigo-600'
                : 'bg-gray-50 text-gray-800 border-gray-300 hover:bg-gray-100 dark:bg-gray-700 dark:text-gray-100 dark:border-gray-600 dark:hover:bg-gray-600'
            }`}
          >
            <div className="text-base sm:text-lg">{mood}</div>
            <div
              className={`text-[10px] sm:text-xs mt-1 leading-tight ${
                selectedMood === mood ? 'text-white' : 'text-gray-600 dark:text-gray-300'
              }`}
            >
              {MOOD_LABELS[mood]}
            </div>
          </button>
        ))}
      </div>

      <label className="block text-sm text-gray-700 dark:text-gray-300 mb-4">
        Journal note (optional)
        <textarea
          value={note}
          onChange={(e) => setNote(e.target.value)}
          maxLength={NOTE_MAX}
          rows={3}
          placeholder="What's on your mind?"
          className={`${noteInputClass} mt-1`}
        />
        <span className="block text-right text-xs text-gray-500 dark:text-gray-400">
          {note.length} / {NOTE_MAX}
        </span>
      </label>

      <button
        onClick={handleSubmit}
        disabled={!selectedMood}
        className={`w-full mb-6 min-h-[44px] py-3 px-4 rounded-lg font-medium transition-colors ${
          selectedMood
            ? 'bg-indigo-600 text-white hover:bg-indigo-700'
            : 'bg-gray-200 text-gray-500 cursor-not-allowed dark:bg-gray-700 dark:text-gray-400'
        }`}
      >
        Save how I feel
      </button>

      {latestEntry && (
        <div className="mb-6 p-4 bg-indigo-50 dark:bg-indigo-950/50 rounded-lg">
          <p className="text-sm text-gray-600 dark:text-gray-300 mb-1">Last recorded mood:</p>
          <p className="text-lg font-semibold text-indigo-700 dark:text-indigo-300">
            {latestEntry.mood} – {MOOD_LABELS[latestEntry.mood] || 'Mood'}
          </p>
          <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
            {latestEntry.date} at {latestEntry.time}
          </p>
          {latestEntry.note && (
            <p className="text-sm text-gray-700 dark:text-gray-200 mt-2 whitespace-pre-wrap break-words">
              {latestEntry.note}
            </p>
          )}
        </div>
      )}

      <div className="space-y-2 max-h-64 overflow-y-auto">
        {moodEntries.length === 0 ? (
          <p className="text-gray-500 dark:text-gray-400 text-center py-4">
            No moods logged yet. Choose how you feel to get started.
          </p>
        ) : (
          [...moodEntries]
            .sort((a, b) => b.id - a.id)
            .map((entry) => (
              <div
                key={entry.id}
                className="flex flex-col gap-2 p-3 bg-gray-50 dark:bg-gray-700 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-600 transition-colors"
              >
                <div className="flex flex-col gap-2 sm:flex-row sm:justify-between sm:items-center">
                  <div className="min-w-0">
                    <span className="font-medium text-gray-800 dark:text-gray-100">
                      {entry.mood} – {MOOD_LABELS[entry.mood] || 'Mood'}
                    </span>
                    <span className="text-gray-500 dark:text-gray-300 text-sm sm:ml-2 block sm:inline">
                      • {entry.date} at {entry.time}
                    </span>
                  </div>
                  <div className="flex gap-1 self-start sm:self-auto">
                    <button
                      onClick={() => startEdit(entry)}
                      className="min-h-[44px] text-indigo-600 hover:text-indigo-800 dark:text-indigo-300 dark:hover:text-indigo-200 font-medium text-sm px-3 py-2 rounded hover:bg-indigo-50 dark:hover:bg-indigo-950/50 transition-colors"
                    >
                      {entry.note ? 'Edit note' : 'Add note'}
                    </button>
                    <button
                      onClick={() => {
                        if (window.confirm('Delete this mood entry?')) {
                          deleteMoodEntry(entry.id)
                        }
                      }}
                      className="min-h-[44px] text-red-500 hover:text-red-700 dark:text-red-400 dark:hover:text-red-300 font-medium text-sm px-3 py-2 rounded hover:bg-red-50 dark:hover:bg-red-950/50 transition-colors"
                      title="Delete this entry"
                    >
                      Delete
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
                      aria-label="Edit note"
                      className={noteInputClass}
                    />
                    <div className="flex gap-2 mt-2">
                      <button
                        onClick={() => saveEdit(entry.id)}
                        className="min-h-[44px] px-4 rounded-lg font-medium bg-indigo-600 text-white hover:bg-indigo-700 transition-colors"
                      >
                        Save
                      </button>
                      <button
                        onClick={() => setEditingId(null)}
                        className="min-h-[44px] px-4 rounded-lg font-medium border border-gray-300 text-gray-700 hover:bg-gray-100 dark:border-gray-600 dark:text-gray-200 dark:hover:bg-gray-600 transition-colors"
                      >
                        Cancel
                      </button>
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
            ))
        )}
      </div>
    </div>
  )
}

export default MoodTracker