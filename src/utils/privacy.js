import { useSyncExternalStore } from 'react'

const KEY = 'localOnlyAI'

function read() {
  try {
    return localStorage.getItem(KEY) === '1'
  } catch {
    return false
  }
}

let state = read()
const listeners = new Set()

export const isLocalOnly = () => state

export function setLocalOnly(value) {
  state = Boolean(value)
  try {
    localStorage.setItem(KEY, state ? '1' : '0')
  } catch {
    /* ignore */
  }
  listeners.forEach((listener) => listener())
}

const subscribe = (listener) => {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

export function useLocalOnly() {
  return useSyncExternalStore(subscribe, () => state)
}