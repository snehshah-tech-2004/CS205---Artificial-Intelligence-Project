import { createContext, useContext, useState, useEffect, useRef } from 'react'
import { loadData, saveData, saveFileHandleInfo, getFileHandleInfo } from '../utils/storage'
import { createFile, openFile, writeFile, readFile } from '../utils/fileOperations'

const HealthDataContext = createContext()

export function HealthDataProvider({ children }) {
  const [initial] = useState(loadData)
  const [moodEntries, setMoodEntries] = useState(initial.moodEntries)
  const [sleepEntries, setSleepEntries] = useState(initial.sleepEntries)
  const [waterEntries, setWaterEntries] = useState(initial.waterEntries)
  const [waterGoal, setWaterGoal] = useState(initial.waterGoal)
  const [exerciseEntries, setExerciseEntries] = useState(initial.exerciseEntries)
  const [mealEntries, setMealEntries] = useState(initial.mealEntries)
  const [calorieGoal, setCalorieGoal] = useState(initial.calorieGoal)
  const [medications, setMedications] = useState(initial.medications)
  const [doseLogs, setDoseLogs] = useState(initial.doseLogs)
  const [isLoaded, setIsLoaded] = useState(true)
  const [fileHandle, setFileHandle] = useState(null)
  const [fileStatus, setFileStatus] = useState('none') // 'none', 'saving', 'saved', 'error'
  const fileHandleRef = useRef(null)

  // Load data on startup
  useEffect(() => {
    async function initialize() {
      // Load from localStorage first
      const loaded = loadData()
      setMoodEntries(loaded.moodEntries)
      setSleepEntries(loaded.sleepEntries)
      setWaterEntries(loaded.waterEntries)
      setWaterGoal(loaded.waterGoal)
      setExerciseEntries(loaded.exerciseEntries)
      setMealEntries(loaded.mealEntries)
      setCalorieGoal(loaded.calorieGoal)
      setMedications(loaded.medications)
      setDoseLogs(loaded.doseLogs)
      setIsLoaded(true)

      // Try to set up file auto-save
      const handleInfo = getFileHandleInfo()
      if (handleInfo && 'showOpenFilePicker' in window) {
        const handle = await openFile()
        if (handle) {
          fileHandleRef.current = handle
          setFileHandle(handle)

          // Load data from file if it's newer
          const fileData = await readFile(handle)
          if (fileData?.moodEntries) {
            const fileDate = fileData.lastSaved ? new Date(fileData.lastSaved) : null
            const storageDate = loaded.moodEntries.length > 0
              ? new Date(Math.max(...loaded.moodEntries.map(e => e.id)))
              : null

            if (!storageDate || (fileDate && fileDate > storageDate)) {
              const fileSleep = fileData.sleepEntries || []
              const fileWater = fileData.waterEntries || []
              const fileGoal = fileData.waterGoal || 2000
              const fileExercise = fileData.exerciseEntries || []
              const fileMeals = fileData.mealEntries || []
              const fileCalorieGoal = fileData.calorieGoal || 2000
              const fileMeds = fileData.medications || []
              const fileDoses = fileData.doseLogs || []
              setMoodEntries(fileData.moodEntries)
              setSleepEntries(fileSleep)
              setWaterEntries(fileWater)
              setWaterGoal(fileGoal)
              setExerciseEntries(fileExercise)
              setMealEntries(fileMeals)
              setCalorieGoal(fileCalorieGoal)
              setMedications(fileMeds)
              setDoseLogs(fileDoses)
              saveData({
                moodEntries: fileData.moodEntries,
                sleepEntries: fileSleep,
                waterEntries: fileWater,
                waterGoal: fileGoal,
                exerciseEntries: fileExercise,
                mealEntries: fileMeals,
                calorieGoal: fileCalorieGoal,
                medications: fileMeds,
                doseLogs: fileDoses,
              })
            }
          }
        }
      } else {
        // Auto-setup file on first use
        const handle = await createFile()
        if (handle) {
          fileHandleRef.current = handle
          setFileHandle(handle)
          saveFileHandleInfo(handle)
          await writeFile(handle, {
            moodEntries: loaded.moodEntries,
            sleepEntries: loaded.sleepEntries,
            waterEntries: loaded.waterEntries,
            waterGoal: loaded.waterGoal,
            exerciseEntries: loaded.exerciseEntries,
            mealEntries: loaded.mealEntries,
            calorieGoal: loaded.calorieGoal,
            medications: loaded.medications,
            doseLogs: loaded.doseLogs,
            lastSaved: new Date().toISOString()
          })
        }
      }
    }

    initialize()
  }, [])

  // Auto-save to localStorage and file when data changes
  useEffect(() => {
    if (isLoaded) {
      saveData({
        moodEntries,
        sleepEntries,
        waterEntries,
        waterGoal,
        exerciseEntries,
        mealEntries,
        calorieGoal,
        medications,
        doseLogs,
      })
      saveToFile()
    }
  }, [
    moodEntries,
    sleepEntries,
    waterEntries,
    waterGoal,
    exerciseEntries,
    mealEntries,
    calorieGoal,
    medications,
    doseLogs,
    isLoaded,
  ])

  async function saveToFile() {
    const handle = fileHandleRef.current
    if (!handle) return

    setFileStatus('saving')
    const success = await writeFile(handle, {
      moodEntries,
      sleepEntries,
      waterEntries,
      waterGoal,
      exerciseEntries,
      mealEntries,
      calorieGoal,
      medications,
      doseLogs,
      lastSaved: new Date().toISOString()
    })

    if (success) {
      setFileStatus('saved')
      setTimeout(() => setFileStatus('none'), 2000)
    } else {
      setFileStatus('error')
      setTimeout(() => setFileStatus('none'), 3000)
    }
  }

  async function setupFileHandle() {
    const handle = await createFile()
    if (handle) {
      fileHandleRef.current = handle
      setFileHandle(handle)
      saveFileHandleInfo(handle)
      await saveToFile()
      return true
    }
    return false
  }

  async function loadFromFile() {
    const handle = await openFile()
    if (handle) {
      fileHandleRef.current = handle
      setFileHandle(handle)
      saveFileHandleInfo(handle)

      const data = await readFile(handle)
      if (data?.moodEntries) {
        const fileSleep = data.sleepEntries || []
        const fileWater = data.waterEntries || []
        const fileGoal = data.waterGoal || 2000
        const fileExercise = data.exerciseEntries || []
        const fileMeals = data.mealEntries || []
        const fileCalorieGoal = data.calorieGoal || 2000
        const fileMeds = data.medications || []
        const fileDoses = data.doseLogs || []
        setMoodEntries(data.moodEntries)
        setSleepEntries(fileSleep)
        setWaterEntries(fileWater)
        setWaterGoal(fileGoal)
        setExerciseEntries(fileExercise)
        setMealEntries(fileMeals)
        setCalorieGoal(fileCalorieGoal)
        setMedications(fileMeds)
        setDoseLogs(fileDoses)
        saveData({
          moodEntries: data.moodEntries,
          sleepEntries: fileSleep,
          waterEntries: fileWater,
          waterGoal: fileGoal,
          exerciseEntries: fileExercise,
          mealEntries: fileMeals,
          calorieGoal: fileCalorieGoal,
          medications: fileMeds,
          doseLogs: fileDoses,
        })
        return true
      }
    }
    return false
  }

  // All updates below use functional setState so several quick additions never overwrite each other.
  const addMoodEntry = (entry) => {
    setMoodEntries((prev) => [...prev, entry])
  }

  const deleteMoodEntry = (id) => {
    setMoodEntries((prev) => prev.filter((entry) => entry.id !== id))
  }

  const updateMoodEntry = (id, changes) => {
    setMoodEntries((prev) => prev.map((entry) => (entry.id === id ? { ...entry, ...changes } : entry)))
  }

  const addSleepEntry = (entry) => {
    setSleepEntries((prev) => [...prev, entry])
  }

  const deleteSleepEntry = (id) => {
    setSleepEntries((prev) => prev.filter((entry) => entry.id !== id))
  }

  const addWaterEntry = (entry) => {
    setWaterEntries((prev) => [...prev, entry])
  }

  const deleteWaterEntry = (id) => {
    setWaterEntries((prev) => prev.filter((entry) => entry.id !== id))
  }

  const addExerciseEntry = (entry) => {
    setExerciseEntries((prev) => [...prev, entry])
  }

  const deleteExerciseEntry = (id) => {
    setExerciseEntries((prev) => prev.filter((entry) => entry.id !== id))
  }

  const addMealEntry = (entry) => {
    setMealEntries((prev) => [...prev, entry])
  }

  const deleteMealEntry = (id) => {
    setMealEntries((prev) => prev.filter((entry) => entry.id !== id))
  }

  const addMedication = (medication) => {
    setMedications((prev) => [...prev, medication])
  }

  const deleteMedication = (id) => {
    setMedications((prev) => prev.filter((med) => med.id !== id))
    setDoseLogs((prev) => prev.filter((log) => log.medId !== id))
  }

  const addDoseLog = (log) => {
    setDoseLogs((prev) => [...prev, log])
  }

  const deleteDoseLog = (id) => {
    setDoseLogs((prev) => prev.filter((log) => log.id !== id))
  }

  const setAllData = (
    moodEntries,
    sleepEntries = [],
    waterEntries = [],
    waterGoal = 2000,
    exerciseEntries = [],
    mealEntries = [],
    calorieGoal = 2000,
    medications = [],
    doseLogs = []
  ) => {
    setMoodEntries(moodEntries)
    setSleepEntries(sleepEntries)
    setWaterEntries(waterEntries)
    setWaterGoal(waterGoal)
    setExerciseEntries(exerciseEntries)
    setMealEntries(mealEntries)
    setCalorieGoal(calorieGoal)
    setMedications(medications)
    setDoseLogs(doseLogs)
  }

  const exportData = () => {
    const data = {
      moodEntries,
      sleepEntries,
      waterEntries,
      waterGoal,
      exerciseEntries,
      mealEntries,
      calorieGoal,
      medications,
      doseLogs,
      exportedAt: new Date().toISOString(),
    }
    return JSON.stringify(data, null, 2)
  }

  const importData = (jsonString) => {
    try {
      const data = JSON.parse(jsonString)
      if (data.moodEntries && Array.isArray(data.moodEntries)) {
        setAllData(
          data.moodEntries,
          Array.isArray(data.sleepEntries) ? data.sleepEntries : [],
          Array.isArray(data.waterEntries) ? data.waterEntries : [],
          Number.isFinite(data.waterGoal) && data.waterGoal > 0 ? data.waterGoal : 2000,
          Array.isArray(data.exerciseEntries) ? data.exerciseEntries : [],
          Array.isArray(data.mealEntries) ? data.mealEntries : [],
          Number.isFinite(data.calorieGoal) && data.calorieGoal > 0 ? data.calorieGoal : 2000,
          Array.isArray(data.medications) ? data.medications : [],
          Array.isArray(data.doseLogs) ? data.doseLogs : []
        )
        return true
      }
      return false
    } catch (error) {
      console.error('Error importing data:', error)
      return false
    }
  }

  return (
    <HealthDataContext.Provider
      value={{
        moodEntries,
        addMoodEntry,
        deleteMoodEntry,
        updateMoodEntry,
        sleepEntries,
        addSleepEntry,
        deleteSleepEntry,
        waterEntries,
        addWaterEntry,
        deleteWaterEntry,
        waterGoal,
        setWaterGoal,
        exerciseEntries,
        addExerciseEntry,
        deleteExerciseEntry,
        mealEntries,
        addMealEntry,
        deleteMealEntry,
        calorieGoal,
        setCalorieGoal,
        medications,
        addMedication,
        deleteMedication,
        doseLogs,
        addDoseLog,
        deleteDoseLog,
        exportData,
        importData,
        setAllData,
        setupFileHandle,
        loadFromFile,
        fileHandle,
        fileStatus,
      }}
    >
      {children}
    </HealthDataContext.Provider>
  )
}

export function useHealthData() {
  const context = useContext(HealthDataContext)
  if (!context) {
    throw new Error('useHealthData must be used within HealthDataProvider')
  }
  return context
}