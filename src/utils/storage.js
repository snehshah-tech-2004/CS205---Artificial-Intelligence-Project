const STORAGE_KEY = 'healthTrackingData'
const FILE_HANDLE_KEY = 'healthTrackingFileHandle'

export function loadData() {
  try {
    const stored = localStorage.getItem(STORAGE_KEY)
    if (stored) {
      const data = JSON.parse(stored)
      return {
        moodEntries: data.moodEntries || [],
        sleepEntries: data.sleepEntries || [],
        waterEntries: data.waterEntries || [],
        waterGoal: data.waterGoal || 2000,
        exerciseEntries: data.exerciseEntries || [],
        mealEntries: data.mealEntries || [],
        calorieGoal: data.calorieGoal || 2000,
        medications: data.medications || [],
        doseLogs: data.doseLogs || [],
      }
    }
  } catch (error) {
    console.error('Error loading from localStorage:', error)
  }
  return {
    moodEntries: [],
    sleepEntries: [],
    waterEntries: [],
    waterGoal: 2000,
    exerciseEntries: [],
    mealEntries: [],
    calorieGoal: 2000,
    medications: [],
    doseLogs: [],
  }
}

export function saveData(data) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data))
  } catch (error) {
    console.error('Error saving to localStorage:', error)
  }
}

export function saveFileHandleInfo(fileHandle) {
  const info = { name: fileHandle.name, kind: fileHandle.kind }
  localStorage.setItem(FILE_HANDLE_KEY, JSON.stringify(info))
}

export function getFileHandleInfo() {
  try {
    const stored = localStorage.getItem(FILE_HANDLE_KEY)
    return stored ? JSON.parse(stored) : null
  } catch (error) {
    return null
  }
}