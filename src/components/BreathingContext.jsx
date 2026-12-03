import { createContext, useCallback, useContext, useState } from 'react'
import BreathingExercise from './BreathingExercise'

const BreathingContext = createContext(() => {})

export function BreathingProvider({ children }) {
  const [open, setOpen] = useState(false)
  const openBreathing = useCallback(() => setOpen(true), [])

  return (
    <BreathingContext.Provider value={openBreathing}>
      {children}
      {open && <BreathingExercise onClose={() => setOpen(false)} />}
    </BreathingContext.Provider>
  )
}

export function useBreathing() {
  return useContext(BreathingContext)
}