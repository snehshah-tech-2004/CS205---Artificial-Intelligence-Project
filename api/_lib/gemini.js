const ALLOWED_ORIGINS = ['https://localhost', 'capacitor://localhost']
const FAST_MODEL = 'gemini-3.5-flash-lite'
const DEFAULT_BACKUP = 'gemini-3.7-flash'
const TRANSIENT = new Set([408, 429, 500, 502, 503, 504])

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
  if (typeof idToken !== 'string' || !idToken) return null
  if (!key) throw new Error('Firebase server key missing')
  try {
    const res = await fetch(`https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=${key}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ idToken }),
      signal: AbortSignal.timeout(4500),
    })
    if (!res.ok) {
      const code = (await res.json().catch(() => ({}))).error?.message
      if (['INVALID_ID_TOKEN', 'TOKEN_EXPIRED', 'USER_NOT_FOUND', 'USER_DISABLED'].includes(code)) return null
      throw new Error('Firebase lookup unavailable')
    }
    const data = await res.json()
    return data.users?.[0]?.localId || null
  } catch {
    throw new Error('Firebase lookup unavailable')
  }
}

// Returns true when the request was an OPTIONS preflight and has already been answered.
export function setCors(req, res) {
  const origin = req.headers.origin
  if (ALLOWED_ORIGINS.includes(origin)) {
    res.setHeader('Access-Control-Allow-Origin', origin)
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type')
    res.setHeader('Access-Control-Expose-Headers', 'X-AI-Availability')
    res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS')
    res.setHeader('Vary', 'Origin')
  }
  if (req.method === 'OPTIONS') {
    res.status(204).end()
    return true
  }
  return false
}

// At most two attempts. Each deadline covers downloading and parsing the reply.
export async function callGemini({ system, contents, maxOutputTokens = 1500, temperature = 0.6, json = false, parse }, res) {
  const apiKey = process.env.GEMINI_API_KEY?.trim()
  if (!apiKey) {
    console.error('AI configuration: missing Gemini key')
    return null
  }
  const primary = process.env.GEMINI_MODEL?.trim() || FAST_MODEL
  const backup = process.env.GEMINI_FALLBACK_MODEL?.trim() || (primary === FAST_MODEL ? DEFAULT_BACKUP : FAST_MODEL)
  const models = [primary, backup]
  let unavailable = false
  for (const [index, model] of models.entries()) {
    unavailable = false
    const configured = index === 0 && process.env.GEMINI_THINKING_LEVEL?.trim().toUpperCase()
    const level = configured || (model === DEFAULT_BACKUP ? 'LOW' : undefined)
    const generationConfig = { temperature, maxOutputTokens }
    if (json) generationConfig.responseMimeType = 'application/json'
    if (level) generationConfig.thinkingConfig = { thinkingLevel: level }
    const started = Date.now()
    try {
      const response = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'x-goog-api-key': apiKey },
          signal: AbortSignal.timeout(index === 0 ? 8000 : 6500),
          body: JSON.stringify({ systemInstruction: { parts: [{ text: system }] }, contents, generationConfig }),
        }
      )
      if (!response.ok) {
        console.warn('Gemini HTTP', model, response.status, Date.now() - started)
        // A backup may support generation when the configured model or its settings do not.
        unavailable = TRANSIENT.has(response.status)
        if (unavailable || ([400, 404].includes(response.status) && backup !== primary)) continue
        return null
      }

      const data = await response.json()
      const candidate = data.candidates?.[0]
      const reason = candidate?.finishReason
      if (data.promptFeedback?.blockReason || (reason && !['STOP', 'MAX_TOKENS'].includes(reason))) {
        console.warn('Gemini stopped', model, reason || 'blocked')
        return null
      }
      const answer = (candidate?.content?.parts || []).filter(part => !part.thought)
        .map(part => part.text || '').join('').trim()
      if (answer && reason !== 'MAX_TOKENS') {
        const value = parse ? parse(answer) : answer
        if (value) return value
      }
      console.warn('Gemini incomplete response', model, reason || 'unknown')
    } catch {
      unavailable = true
      console.warn('Gemini transport or response error', model, Date.now() - started)
    }
  }
  if (unavailable) res?.setHeader?.('X-AI-Availability', 'temporary')
  return null
}