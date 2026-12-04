import { useSyncExternalStore } from 'react'

const KEY = 'goalTargets'
const DEFAULTS = { sleep: 8, exercise: 30 }

function read() {
  try {
    const saved = JSON.parse(localStorage.getItem(KEY))
    return {
      sleep: Number.isFinite(saved?.sleep) && saved.sleep >= 4 && saved.sleep <= 12 ? saved.sleep : DEFAULTS.sleep,
      exercise:
        Number.isFinite(saved?.exercise) && saved.exercise >= 5 && saved.exercise <= 300
          ? saved.exercise
          : DEFAULTS.exercise,
    }
  } catch {
    return { ...DEFAULTS }
  }
}

let state = read()
const listeners = new Set()

export function setGoalTargets(patch) {
  state = { ...state, ...patch }
  try {
    localStorage.setItem(KEY, JSON.stringify(state))
  } catch {
    /* ignore */
  }
  listeners.forEach((listener) => listener())
}

const subscribe = (listener) => {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

export function useGoalTargets() {
  return useSyncExternalStore(subscribe, () => state)
}