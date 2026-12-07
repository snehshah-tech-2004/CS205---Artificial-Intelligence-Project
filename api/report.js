import { LANGUAGES, callGemini, isLimited, setCors, verifyUser } from './_lib/gemini.js'

export const config = { maxDuration: 60 }

const MAX_SUMMARY = 6000

function parseReport(text) {
  const clean = text
    .replace(/^```(?:json)?/i, '')
    .replace(/```$/, '')
    .trim()

  let data
  try {
    data = JSON.parse(clean)
  } catch {
    return null
  }
  if (!data || typeof data.headline !== 'string' || typeof data.tip !== 'string' || !Array.isArray(data.highlights)) {
    return null
  }

  const headline = data.headline.trim().slice(0, 80)
  const tip = data.tip.trim().slice(0, 140)
  const highlights = data.highlights
    .filter((item) => typeof item === 'string' && item.trim())
    .slice(0, 3)
    .map((item) => item.trim().slice(0, 140))

  if (!headline || !tip || highlights.length === 0) return null
  return { headline, highlights, tip }
}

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
  if (isLimited(`report:${uid}`, 4)) return res.status(429).json({ error: 'rate' })

  const languageName = LANGUAGES[language] || 'English'
  const system = [
    'You write a short, upbeat weekly wellbeing report for a mood tracking app.',
    "You receive daily numbers (mood 1-5, sleep, water, exercise, food, activity tags) for the user's recent days.",
    'Reply with ONLY a JSON object, no markdown, in exactly this shape:',
    '{"headline": string, "highlights": [string, string, string], "tip": string}',
    'headline: one short, specific sentence summarising the week (max 80 characters).',
    'highlights: exactly 3 short observations based on real numbers in the data (max 140 characters each).',
    'tip: one gentle, practical suggestion for next week (max 140 characters).',
    'Be warm and specific, mention real numbers, never diagnose, never give medical advice, never mention medication.',
    'If there is little data, say so honestly.',
    `Write all text in ${languageName}.`,
  ].join('\n')

  const report = await callGemini({
    system,
    contents: [{ role: 'user', parts: [{ text: summary }] }],
    maxOutputTokens: 1200,
    temperature: 0.6,
    json: true,
    parse: parseReport,
  }, res)
  if (!report) return res.status(502).json({ error: 'upstream' })

  return res.status(200).json(report)
}