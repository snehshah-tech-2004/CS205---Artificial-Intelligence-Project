const MODEL = process.env.GEMINI_MODEL || 'gemini-3.7-flash'
const ALLOWED_ORIGINS = ['https://localhost', 'capacitor://localhost']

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

export async function callGemini({ system, contents, maxOutputTokens = 4000, temperature = 0.6, json = false }) {
  try {
    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${MODEL}:generateContent`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-goog-api-key': process.env.GEMINI_API_KEY || '',
        },
        body: JSON.stringify({
          systemInstruction: { parts: [{ text: system }] },
          contents,
          generationConfig: {
            temperature,
            maxOutputTokens,
            ...(json ? { responseMimeType: 'application/json' } : {}),
          },
        }),
      }
    )
    if (!response.ok) return null

    const data = await response.json()
    const text = (data.candidates?.[0]?.content?.parts || [])
      .map((part) => part.text || '')
      .join('')
      .trim()
    return text || null
  } catch {
    return null
  }
}