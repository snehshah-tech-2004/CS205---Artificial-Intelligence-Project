import { useSyncExternalStore } from 'react'
import '../a11y.css'

const KEY = 'accessibility'
const SIZES = { normal: '100%', large: '112.5%', xlarge: '125%' }
const DEFAULTS = { textSize: 'normal', contrast: false, reduceMotion: false }

function read() {
  try {
    const saved = JSON.parse(localStorage.getItem(KEY))
    return {
      textSize: saved && saved.textSize in SIZES ? saved.textSize : DEFAULTS.textSize,
      contrast: Boolean(saved?.contrast),
      reduceMotion: Boolean(saved?.reduceMotion),
    }
  } catch {
    return { ...DEFAULTS }
  }
}

function apply(settings) {
  const root = document.documentElement
  root.style.fontSize = SIZES[settings.textSize]
  root.classList.toggle('a11y-contrast', settings.contrast)
  root.classList.toggle('a11y-reduce-motion', settings.reduceMotion)
}

let state = read()
const listeners = new Set()
apply(state)

export function setA11y(patch) {
  state = { ...state, ...patch }
  try {
    localStorage.setItem(KEY, JSON.stringify(state))
  } catch {
    /* ignore */
  }
  apply(state)
  listeners.forEach((listener) => listener())
}

const subscribe = (listener) => {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

export function useA11y() {
  return useSyncExternalStore(subscribe, () => state)
}