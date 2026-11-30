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
              setMoodEntries(fileData.moodEntries)
              setSleepEntries(fileSleep)
              setWaterEntries(fileWater)
              setWaterGoal(fileGoal)
              setExerciseEntries(fileExercise)
              saveData({
                moodEntries: fileData.moodEntries,
                sleepEntries: fileSleep,
                waterEntries: fileWater,
                waterGoal: fileGoal,
                exerciseEntries: fileExercise,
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
      saveData({ moodEntries, sleepEntries, waterEntries, waterGoal, exerciseEntries })
      saveToFile()
    }
  }, [moodEntries, sleepEntries, waterEntries, waterGoal, exerciseEntries, isLoaded])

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
        setMoodEntries(data.moodEntries)
        setSleepEntries(fileSleep)
        setWaterEntries(fileWater)
        setWaterGoal(fileGoal)
        setExerciseEntries(fileExercise)
        saveData({
          moodEntries: data.moodEntries,
          sleepEntries: fileSleep,
          waterEntries: fileWater,
          waterGoal: fileGoal,
          exerciseEntries: fileExercise,
        })
        return true
      }
    }
    return false
  }

  const addMoodEntry = (entry) => {
    setMoodEntries([...moodEntries, entry])
  }

  const deleteMoodEntry = (id) => {
    setMoodEntries(moodEntries.filter(entry => entry.id !== id))
  }

  const addSleepEntry = (entry) => {
    setSleepEntries([...sleepEntries, entry])
  }

  const deleteSleepEntry = (id) => {
    setSleepEntries(sleepEntries.filter(entry => entry.id !== id))
  }

  const addWaterEntry = (entry) => {
    setWaterEntries([...waterEntries, entry])
  }

  const deleteWaterEntry = (id) => {
    setWaterEntries(waterEntries.filter(entry => entry.id !== id))
  }

  const addExerciseEntry = (entry) => {
    setExerciseEntries([...exerciseEntries, entry])
  }

  const deleteExerciseEntry = (id) => {
    setExerciseEntries(exerciseEntries.filter(entry => entry.id !== id))
  }

  const setAllData = (moodEntries, sleepEntries = [], waterEntries = [], waterGoal = 2000, exerciseEntries = []) => {
    setMoodEntries(moodEntries)
    setSleepEntries(sleepEntries)
    setWaterEntries(waterEntries)
    setWaterGoal(waterGoal)
    setExerciseEntries(exerciseEntries)
  }

  const exportData = () => {
    const data = {
      moodEntries,
      sleepEntries,
      waterEntries,
      waterGoal,
      exerciseEntries,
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
          Array.isArray(data.exerciseEntries) ? data.exerciseEntries : []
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