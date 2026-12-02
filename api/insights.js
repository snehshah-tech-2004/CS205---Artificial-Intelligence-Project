const MODEL = process.env.GEMINI_MODEL || 'gemini-3.7-flash'
const LANGUAGES = { en: 'English', hi: 'Hindi', gu: 'Gujarati' }
const MAX_SUMMARY = 6000

const hits = new Map()
function isLimited(uid) {
  const now = Date.now()
  const recent = (hits.get(uid) || []).filter((time) => now - time < 60000)
  const limited = recent.length >= 3
  if (!limited) recent.push(now)
  hits.set(uid, recent)
  return limited
}

async function verifyUser(idToken) {
  const key = process.env.FIREBASE_API_KEY || process.env.VITE_FIREBASE_API_KEY
  if (!key || typeof idToken !== 'string') return null
  const res = await fetch(`https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=${key}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ idToken }),
  })
  if (!res.ok) return null
  const data = await res.json()
  return data.users?.[0]?.localId || null
}

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST')
    return res.status(405).json({ error: 'method' })
  }

  const { idToken, summary, language } = req.body || {}
  if (typeof summary !== 'string' || !summary.trim() || summary.length > MAX_SUMMARY) {
    return res.status(400).json({ error: 'bad_request' })
  }

  const uid = await verifyUser(idToken)
  if (!uid) return res.status(401).json({ error: 'auth' })
  if (isLimited(uid)) return res.status(429).json({ error: 'rate' })

  const languageName = LANGUAGES[language] || 'English'
  const system =
    'You are a supportive wellbeing assistant inside a mood tracking app. ' +
    'You receive a short daily summary of a user\'s mood (1-5), sleep, water, exercise and food from the last 30 days. ' +
    'Reply with 3 or 4 short observations about patterns in the data, then 2 gentle, practical suggestions. ' +
    'Use plain text with each point on its own line starting with "- ". ' +
    'Only mention patterns that are actually in the data and say so when data is too sparse. ' +
    'Never diagnose, never give medical advice, never mention medication. ' +
    `Write the whole reply in ${languageName}. Keep it under 150 words.`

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
          contents: [{ role: 'user', parts: [{ text: summary }] }],
          generationConfig: { temperature: 0.6, maxOutputTokens: 4000 },
        }),
      }
    )
    if (!response.ok) return res.status(502).json({ error: 'upstream' })

    const data = await response.json()
    const text = (data.candidates?.[0]?.content?.parts || [])
      .map((part) => part.text || '')
      .join('')
      .trim()
    if (!text) return res.status(502).json({ error: 'empty' })

    return res.status(200).json({ text })
  } catch {
    return res.status(502).json({ error: 'upstream' })
  }
}