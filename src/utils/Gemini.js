const MODEL = process.env.GEMINI_MODEL || 'gemini-3.7-flash'
const THINKING_LEVEL = process.env.GEMINI_THINKING_LEVEL
const ALLOWED_ORIGINS = ['https://localhost', 'capacitor://localhost']
const RETRY_STATUSES = [429, 500, 503]

export const LANGUAGES = { en: 'English', hi: 'Hindi', gu: 'Gujarati' }

const hits = new Map()

export function isLimited(key, max, windowMs = 60000) {
  const now = Date.now()
  const recent = (hits.get(key) || []).filter((time) => now - time < windowMs)
  const limited = recent.length >= max
  if (!limited) recent.push(now)
  hits.set(key, recent)
  return limited
}

export async function verifyUser(idToken) {
  const key = process.env.FIREBASE_API_KEY || process.env.VITE_FIREBASE_API_KEY
  if (!key || typeof idToken !== 'string') return null
  try {
    const res = await fetch(`https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=${key}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ idToken }),
    })
    if (!res.ok) return null
    const data = await res.json()
    return data.users?.[0]?.localId || null
  } catch {
    return null
  }
}

// Returns true when the request was an OPTIONS preflight and has already been answered.
export function setCors(req, res) {
  const origin = req.headers.origin
  if (ALLOWED_ORIGINS.includes(origin)) {
    res.setHeader('Access-Control-Allow-Origin', origin)
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type')
    res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS')
    res.setHeader('Vary', 'Origin')
  }
  if (req.method === 'OPTIONS') {
    res.status(204).end()
    return true
  }
  return false
}

const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms))

// Only status codes and finish reasons are logged, never user data.
export async function callGemini({ system, contents, maxOutputTokens = 4000, temperature = 0.6, json = false }) {
  const body = JSON.stringify({
    systemInstruction: { parts: [{ text: system }] },
    contents,
    generationConfig: {
      temperature,
      maxOutputTokens,
      ...(json ? { responseMimeType: 'application/json' } : {}),
      ...(THINKING_LEVEL ? { thinkingConfig: { thinkingLevel: THINKING_LEVEL } } : {}),
    },
  })

  for (let attempt = 0; attempt < 2; attempt += 1) {
    try {
      const response = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${MODEL}:generateContent`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'x-goog-api-key': process.env.GEMINI_API_KEY || '',
          },
          body,
        }
      )

      if (response.ok) {
        const data = await response.json()
        const candidate = data.candidates?.[0]
        const text = (candidate?.content?.parts || [])
          .map((part) => part.text || '')
          .join('')
          .trim()
        if (text) return text
        console.error('gemini empty reply:', candidate?.finishReason || data.promptFeedback?.blockReason || 'unknown')
      } else {
        console.error('gemini status:', response.status)
        if (!RETRY_STATUSES.includes(response.status)) return null
      }
    } catch {
      console.error('gemini network error')
    }

    if (attempt === 0) await wait(900)
  }

  return null
}

// Function-calling variant used by the AI Coach. Returns the model turn as
// { role: 'model', parts: [...] } (text, functionCall and thoughtSignature only),
// or null on failure. The client sends this turn back unchanged on the next step.
export async function callGeminiRaw({ system, contents, tools, maxOutputTokens = 4000, temperature = 0.4 }) {
  const body = JSON.stringify({
    systemInstruction: { parts: [{ text: system }] },
    contents,
    tools,
    generationConfig: {
      temperature,
      maxOutputTokens,
      ...(THINKING_LEVEL ? { thinkingConfig: { thinkingLevel: THINKING_LEVEL } } : {}),
    },
  })

  for (let attempt = 0; attempt < 2; attempt += 1) {
    try {
      const response = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${MODEL}:generateContent`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'x-goog-api-key': process.env.GEMINI_API_KEY || '',
          },
          body,
        }
      )

      if (response.ok) {
        const data = await response.json()
        const candidate = data.candidates?.[0]
        const parts = (candidate?.content?.parts || [])
          .map((part) => {
            const out = {}
            if (typeof part.text === 'string' && !part.thought) out.text = part.text
            if (part.functionCall && typeof part.functionCall.name === 'string') {
              const args = part.functionCall.args
              out.functionCall = {
                name: part.functionCall.name,
                args: args && typeof args === 'object' && !Array.isArray(args) ? args : {},
              }
            }
            if (typeof part.thoughtSignature === 'string') out.thoughtSignature = part.thoughtSignature
            return out
          })
          .filter((part) => part.functionCall || (typeof part.text === 'string' && part.text.trim()))
        if (parts.length) return { role: 'model', parts }
        console.error('gemini empty reply:', candidate?.finishReason || data.promptFeedback?.blockReason || 'unknown')
      } else {
        console.error('gemini status:', response.status)
        if (!RETRY_STATUSES.includes(response.status)) return null
      }
    } catch {
      console.error('gemini network error')
    }

    if (attempt === 0) await wait(900)
  }

  return null
}