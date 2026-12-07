import { LANGUAGES, callGemini, isLimited, setCors, verifyUser } from './_lib/gemini.js'

export const config = { maxDuration: 60 }

const TAG_IDS = ['work', 'study', 'family', 'friends', 'love', 'exercise', 'outdoors', 'relax', 'hobbies', 'music', 'food', 'travel']

function cleanPrompt(text) {
  const firstLine = text.split('\n').find((line) => line.trim()) || ''
  return firstLine
    .replace(/^\s*(?:\d+[.)]|[-*•])\s*/, '')
    .replace(/^["'“”‘’]+|["'“”‘’]+$/g, '')
    .trim()
    .slice(0, 140)
}

export default async function handler(req, res) {
  if (setCors(req, res)) return

  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST')
    return res.status(405).json({ error: 'method' })
  }

  const { idToken, mood, tags, language } = req.body || {}
  const moodValue = mood === undefined || mood === null ? null : mood
  if (moodValue !== null && (!Number.isInteger(moodValue) || moodValue < 1 || moodValue > 5)) {
    return res.status(400).json({ error: 'bad_request' })
  }
  if (tags !== undefined && !Array.isArray(tags)) {
    return res.status(400).json({ error: 'bad_request' })
  }
  const cleanTags = (tags || []).filter((tag) => typeof tag === 'string' && TAG_IDS.includes(tag)).slice(0, 6)

  let uid
  try {
    uid = await verifyUser(idToken)
  } catch {
    console.warn('AI authentication service unavailable')
    return res.status(503).json({ error: 'auth_unavailable' })
  }
  if (!uid) return res.status(401).json({ error: 'auth' })
  if (isLimited(`prompt:${uid}`, 10)) return res.status(429).json({ error: 'rate' })

  const languageName = LANGUAGES[language] || 'English'
  const system = [
    'You write ONE short reflective journaling question for a mood tracking app.',
    moodValue === null
      ? "The user has not chosen today's mood yet."
      : `The user's current mood is ${moodValue} out of 5 (1 = very low, 5 = excellent).`,
    cleanTags.length ? `Activities they mention today: ${cleanTags.join(', ')}.` : 'No activities were selected.',
    'Write a gentle, non-judgmental question tailored to that mood level and those activities.',
    'Maximum 140 characters. Plain text only: no quotes, no numbering, no preamble, no explanation.',
    'Never diagnose and never give medical advice.',
    `Write it in ${languageName}.`,
  ].join('\n')

  const text = await callGemini({
    system,
    contents: [{ role: 'user', parts: [{ text: 'Write the journaling question now.' }] }],
    maxOutputTokens: 1200,
    temperature: 0.9,
    parse: cleanPrompt,
  }, res)
  if (!text) return res.status(502).json({ error: 'upstream' })

  return res.status(200).json({ text })
}