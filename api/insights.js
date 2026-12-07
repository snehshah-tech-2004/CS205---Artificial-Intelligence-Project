import { LANGUAGES, callGemini, isLimited, setCors, verifyUser } from './_lib/gemini.js'

export const config = { maxDuration: 60 }

const MAX_SUMMARY = 6000

export default async function handler(req, res) {
  if (setCors(req, res)) return

  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST')
    return res.status(405).json({ error: 'method' })
  }

  const { idToken, summary, language } = req.body || {}
  if (typeof summary !== 'string' || !summary.trim() || summary.length > MAX_SUMMARY) {
    return res.status(400).json({ error: 'bad_request' })
  }

  let uid
  try {
    uid = await verifyUser(idToken)
  } catch {
    console.warn('AI authentication service unavailable')
    return res.status(503).json({ error: 'auth_unavailable' })
  }
  if (!uid) return res.status(401).json({ error: 'auth' })
  if (isLimited(`insights:${uid}`, 3)) return res.status(429).json({ error: 'rate' })

  const languageName = LANGUAGES[language] || 'English'
  const system =
    'You are a supportive wellbeing assistant inside a mood tracking app. ' +
    "You receive a short daily summary of a user's mood (1-5), sleep, water, exercise and food from the last 30 days. " +
    'Reply with 3 or 4 short observations about patterns in the data, then 2 gentle, practical suggestions. ' +
    'Use plain text with each point on its own line starting with "- ". ' +
    'Only mention patterns that are actually in the data and say so when data is too sparse. ' +
    'Never diagnose, never give medical advice, never mention medication. ' +
    `Write the whole reply in ${languageName}. Keep it under 150 words.`

  const text = await callGemini({
    system,
    contents: [{ role: 'user', parts: [{ text: summary }] }],
    maxOutputTokens: 1200,
    temperature: 0.6,
  }, res)
  if (!text) return res.status(502).json({ error: 'upstream' })

  return res.status(200).json({ text })
}