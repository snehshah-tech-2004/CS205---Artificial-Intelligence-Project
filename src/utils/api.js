import { deviceAnswer } from './deviceAnswers'
import { auth } from '../firebase'
import { isLocalOnly } from './privacy'

// Empty on the web (same origin). Set VITE_API_BASE to the full Vercel URL for a native app build.
export const API_BASE = (import.meta.env.VITE_API_BASE || '').trim().replace(/\/+$/, '')

export class ApiError extends Error {
  constructor(kind) {
    super(kind)
    this.kind = kind
  }
}

export async function callCloudApi(path, body, signal) {
  // Local-only mode: nothing is ever sent to the cloud AI.
  if (isLocalOnly()) throw new ApiError('local')

  const controller = new AbortController()
  const cancel = () => controller.abort()
  if (signal?.aborted) cancel()
  signal?.addEventListener('abort', cancel, { once: true })
  const timer = setTimeout(cancel, 24000)
  const stopped = new Promise((_, reject) => {
    const stop = () => reject(signal?.aborted ? new DOMException('Cancelled', 'AbortError') : new ApiError('timeout'))
    if (controller.signal.aborted) stop()
    else controller.signal.addEventListener('abort', stop, { once: true })
  })

  async function send() {
    const user = auth.currentUser
    if (!user) throw new ApiError('signin')
    const idToken = await user.getIdToken()
    if (controller.signal.aborted) return
    if (isLocalOnly()) throw new ApiError('local')
    if (auth.currentUser !== user) throw new ApiError('signin')
    const res = await fetch(`${API_BASE}${path}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ...body, idToken }),
      signal: controller.signal,
    })
    if (res.status === 401) throw new ApiError('signin')
    if (res.status === 429) throw new ApiError('limit')
    if (res.status === 502) throw new ApiError(res.headers.get('X-AI-Availability') === 'temporary' ? 'unavailable' : 'provider')
    if (res.status === 503) throw new ApiError('service')
    if (res.status === 504) throw new ApiError('timeout')
    if (!res.ok) throw new ApiError('generic')
    if (!res.headers.get('content-type')?.includes('application/json')) throw new ApiError('service')
    return res.json()
  }

  try {
    return await Promise.race([stopped, send()])
  } catch (error) {
    if (error instanceof ApiError || signal?.aborted) throw error
    throw new ApiError(controller.signal.aborted ? 'timeout' : 'network')
  } finally {
    clearTimeout(timer)
    signal?.removeEventListener('abort', cancel)
  }
}

let retryCloudAfter = 0

export async function callApi(path, body, signal) {
  if (signal?.aborted) throw new DOMException('Cancelled', 'AbortError')
  if (isLocalOnly()) return deviceAnswer(path, body)
  const user = auth.currentUser
  if (!user) throw new ApiError('signin')
  if (Date.now() < retryCloudAfter) return deviceAnswer(path, body)
  try {
    return await callCloudApi(path, body, signal)
  } catch (error) {
    if (signal?.aborted || auth.currentUser !== user || error.kind !== 'unavailable') throw error
    retryCloudAfter = Date.now() + 30000
    return deviceAnswer(path, body)
  }
}

export const aiErrorKeys = {
  timeout: 'ai.timeout',
  network: 'ai.network',
  provider: 'ai.provider',
  service: 'ai.service',
  local: 'ai.local',
}
