export function haptic(kind = 'tap') {
    if (typeof navigator === 'undefined' || typeof navigator.vibrate !== 'function') return
    try {
      navigator.vibrate(kind === 'success' ? [10, 30, 14] : kind === 'soft' ? 6 : 10)
    } catch {
      /* vibration is optional */
    }
  }