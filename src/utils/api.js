import { auth } from '../firebase'
import { isLocalOnly } from './privacy'

// Empty on the web (same origin). Set VITE_API_BASE to the full Vercel URL for a native app build.
export const API_BASE = import.meta.env.VITE_API_BASE || ''

export class ApiError extends Error {
  constructor(kind) {
    super(kind)
    this.kind = kind
  }
}

export async function callApi(path, body, signal) {
  // Local-only mode: nothing is ever sent to the cloud AI.
  if (isLocalOnly()) throw new ApiError('local')

  const idToken = await auth.currentUser?.getIdToken()
  if (!idToken) throw new ApiError('signin')

  let res
  try {
    res = await fetch(`${API_BASE}${path}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ...body, idToken }),
      signal,
    })
  } catch (error) {
    if (error.name === 'AbortError') throw error
    throw new ApiError('generic')
  }

  if (res.status === 401) throw new ApiError('signin')
  if (res.status === 429) throw new ApiError('limit')
  if (!res.ok) throw new ApiError('generic')

  try {
    return await res.json()
  } catch {
    throw new ApiError('generic')
  }
}
