import { LANGUAGES, callGemini, isLimited, setCors, verifyUser } from './_lib/gemini.js'

export const config = { maxDuration: 60 }

const MAX_SUMMARY = 6000
const MAX_MESSAGES = 8
const MAX_USER_TEXT = 600
const MAX_ASSISTANT_TEXT = 3000

function cleanMessages(value) {
  if (!Array.isArray(value) || value.length < 1 || value.length > MAX_MESSAGES) return null

  const cleaned = []
  for (const item of value) {
    if (!item || (item.role !== 'user' && item.role !== 'assistant') || typeof item.text !== 'string') return null
    let text = item.text.trim()
    if (text.length < 1) return null

    if (item.role === 'user') {
      if (text.length > MAX_USER_TEXT) return null
    } else {
      // Earlier AI answers are only context, so trim them instead of rejecting.
      text = text.slice(0, MAX_ASSISTANT_TEXT)
    }
    cleaned.push({ role: item.role, text })
  }
  if (cleaned[cleaned.length - 1].role !== 'user') return null
  return cleaned
}

// Gemini wants the conversation to start with the user and to alternate roles.
function toContents(messages) {
  const contents = []
  messages.forEach((message) => {
    const role = message.role === 'assistant' ? 'model' : 'user'
    const last = contents[contents.length - 1]
    if (!last && role === 'model') return
    if (last && last.role === role) {
      last.parts[0].text += `\n${message.text}`
    } else {
      contents.push({ role, parts: [{ text: message.text }] })
    }
  })
  return contents
}

export default async function handler(req, res) {
  if (setCors(req, res)) return

  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST')
    return res.status(405).json({ error: 'method' })
  }

  const { idToken, summary, messages, language } = req.body || {}
  const cleaned = cleanMessages(messages)
  if (typeof summary !== 'string' || !summary.trim() || summary.length > MAX_SUMMARY || !cleaned) {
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
  if (isLimited(`chat:${uid}`, 6)) return res.status(429).json({ error: 'rate' })

  const languageName = LANGUAGES[language] || 'English'
  const system = [
    'You are a warm, concise wellbeing assistant inside a mood tracking app.',
    "Below is the user's data for the last 30 days (daily numbers and activity tags only).",
    'Answer ONLY from this data. Quote specific days or numbers when you can, and say clearly when there is not enough data to answer.',
    'Never diagnose, never give medical advice, never discuss medication.',
    'If the user mentions self-harm, suicide or being in crisis, stop analysing the data, respond with empathy, and encourage them to contact local emergency services or a trusted person right now.',
    "Politely decline topics that are unrelated to the user's wellbeing data.",
    'Keep answers under 150 words in plain text. Short "- " bullets are allowed. No markdown headings.',
    `Write the whole reply in ${languageName}.`,
    '',
    'DATA:',
    summary,
  ].join('\n')

  const text = await callGemini({
    system,
    contents: toContents(cleaned),
    maxOutputTokens: 1200,
    temperature: 0.5,
  }, res)
  if (!text) return res.status(502).json({ error: 'upstream' })

  return res.status(200).json({ text })
}