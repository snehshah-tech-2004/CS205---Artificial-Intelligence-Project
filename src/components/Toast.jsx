import { createContext, useCallback, useContext, useRef, useState } from 'react'
import { Icon } from './Icons'
import { haptic } from '../utils/haptics'

const ToastContext = createContext(() => {})

export function ToastProvider({ children }) {
  const [toast, setToast] = useState(null)
  const timer = useRef(null)

  const show = useCallback((text) => {
    setToast({ text, id: Date.now() })
    haptic('success')
    clearTimeout(timer.current)
    timer.current = setTimeout(() => setToast(null), 2200)
  }, [])

  return (
    <ToastContext.Provider value={show}>
      {children}
      <div
        role="status"
        aria-live="polite"
        className="pointer-events-none fixed inset-x-0 bottom-24 z-50 flex justify-center px-4 sm:bottom-8"
      >
        {toast && (
          <div
            key={toast.id}
            className="flex animate-pop items-center gap-2 rounded-full bg-gray-900 px-4 py-2.5 text-sm font-semibold text-white shadow-xl dark:bg-white dark:text-gray-900"
          >
            <Icon name="check" className="h-4 w-4 text-emerald-400" />
            {toast.text}
          </div>
        )}
      </div>
    </ToastContext.Provider>
  )
}

export function useToast() {
  return useContext(ToastContext)
}