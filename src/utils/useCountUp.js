import { useEffect, useRef, useState } from 'react'

export function useCountUp(target, duration = 700) {
  const [value, setValue] = useState(0)
  const from = useRef(0)

  useEffect(() => {
    const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
    if (reduce || !Number.isFinite(target)) {
      from.current = Number.isFinite(target) ? target : 0
      setValue(from.current)
      return undefined
    }

    const begin = from.current
    const start = performance.now()
    let frame

    const tick = (now) => {
      const progress = Math.min(1, (now - start) / duration)
      const eased = 1 - Math.pow(1 - progress, 3)
      const current = begin + (target - begin) * eased
      from.current = current
      setValue(current)
      if (progress < 1) frame = requestAnimationFrame(tick)
    }

    frame = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(frame)
  }, [target, duration])

  return value
}