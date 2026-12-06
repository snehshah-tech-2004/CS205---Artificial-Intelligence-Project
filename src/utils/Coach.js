import { LANGUAGES, callGeminiRaw, isLimited, setCors, verifyUser } from './_lib/gemini.js'

export const config = { maxDuration: 60 }

const MAX_CONTENTS = 24
const MAX_PARTS = 6
const MAX_USER_TEXT = 500
const MAX_MODEL_TEXT = 3000
const MAX_JSON = 6000
const GOALS = ['water', 'calories', 'sleep', 'exercise']

// The tools run on the user's device. The server only declares them, validates
// the conversation, and relays the model's next step.
const TOOLS = [
  {
    functionDeclarations: [
      {
        name: 'get_overview',
        description:
          'Daily mood, sleep, water, exercise, food and activity-tag numbers for the last N days. Call this first to ground any advice in the real data.',
        parameters: {
          type: 'object',
          properties: { days: { type: 'integer', description: 'How many recent days to read, 7 to 30.' } },
        },
      },
      {
        name: 'get_forecast',
        description:
          "Tomorrow's predicted mood from the on-device model, how reliable it is, and which habits move mood most for this user.",
      },
      {
        name: 'what_if',
        description:
          "Predict tomorrow's mood if the user changes their habits. Omit a field to keep the user's typical value.",
        parameters: {
          type: 'object',
          properties: {
            sleep_hours: { type: 'number', description: 'Hours of sleep, 3 to 12.' },
            exercise_minutes: { type: 'number', description: 'Minutes of exercise, 0 to 120.' },
            water_percent_of_goal: { type: 'number', description: 'Water intake as a percent of the daily goal, 0 to 150.' },
            calorie_percent_of_goal: { type: 'number', description: 'Calories as a percent of the daily goal, 40 to 150.' },
          },
        },
      },
      {
        name: 'get_goals',
        description: "The user's current daily goals and how many they completed today.",
      },
      {
        name: 'propose_goal_change',
        description:
          'Suggest a new daily goal value. This only shows the user a confirmation card; nothing changes until the user taps Apply.',
        parameters: {
          type: 'object',
          properties: {
            goal: { type: 'string', enum: GOALS },
            value: { type: 'number', description: 'water: ml, calories: kcal, sleep: hours, exercise: minutes.' },
          },
          required: ['goal', 'value'],
        },
      },
      {
        name: 'propose_log_water',
        description: 'Suggest logging a water amount. The user must confirm before anything is saved.',
        parameters: {
          type: 'object',
          properties: { ml: { type: 'integer', description: 'Millilitres, 50 to 1000.' } },
          required: ['ml'],
        },
      },
    ],
  },
]

const TOOL_NAMES = TOOLS[0].functionDeclarations.map((tool) => tool.name)

const isObject = (value) => value !== null && typeof value === 'object' && !Array.isArray(value)
const jsonLength = (value) => {
  try {
    return JSON.stringify(value).length
  } catch {
    return Infinity
  }
}

function cleanPart(part, role) {
  if (!isObject(part)) return null
  const out = {}

  if (role === 'model' && typeof part.thoughtSignature === 'string' && part.thoughtSignature.length < 20000) {
    out.thoughtSignature = part.thoughtSignature
  }

  if (typeof part.text === 'string') {
    if (part.text.length > (role === 'user' ? MAX_USER_TEXT : MAX_MODEL_TEXT)) return null
    out.text = part.text
  } else if (role === 'model' && isObject(part.functionCall)) {
    const { name, args } = part.functionCall
    if (!TOOL_NAMES.includes(name)) return null
    const cleanArgs = isObject(args) ? args : {}
    if (jsonLength(cleanArgs) > 1000) return null
    out.functionCall = { name, args: cleanArgs }
  } else if (role === 'user' && isObject(part.functionResponse)) {
    const { name, response } = part.functionResponse
    if (!TOOL_NAMES.includes(name) || !isObject(response) || jsonLength(response) > MAX_JSON) return null
    out.functionResponse = { name, response }
  } else {
    return null
  }
  return out
}

function cleanContents(value) {
  if (!Array.isArray(value) || value.length < 1 || value.length > MAX_CONTENTS) return null

  const cleaned = []
  for (const item of value) {
    if (!isObject(item) || (item.role !== 'user' && item.role !== 'model')) return null
    if (!Array.isArray(item.parts) || item.parts.length < 1 || item.parts.length > MAX_PARTS) return null
    const parts = item.parts.map((part) => cleanPart(part, item.role))
    if (parts.some((part) => !part)) return null
    cleaned.push({ role: item.role, parts })
  }

  if (cleaned[0].role !== 'user' || cleaned[cleaned.length - 1].role !== 'user') return null
  return cleaned
}

export default async function handler(req, res) {
  if (setCors(req, res)) return

  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST')
    return res.status(405).json({ error: 'method' })
  }

  const { idToken, contents, language } = req.body || {}
  const cleaned = cleanContents(contents)
  if (!cleaned) return res.status(400).json({ error: 'bad_request' })

  const uid = await verifyUser(idToken)
  if (!uid) return res.status(401).json({ error: 'auth' })
  // One question can take several tool rounds, so this limit is higher than the other endpoints.
  if (isLimited(`coach:${uid}`, 24)) return res.status(429).json({ error: 'rate' })

  const languageName = LANGUAGES[language] || 'English'
  const system = [
    'You are a warm, concise wellbeing coach inside a mood tracking app.',
    "You can call tools that read the user's own data on their device. Always call get_overview (and get_forecast or what_if when planning ahead) before giving advice, and base every claim on the tool results.",
    'Quote real numbers or days. If the data is too sparse, say so plainly instead of guessing.',
    'To change a goal or log water you may only call propose_goal_change or propose_log_water. These show the user a confirmation card; never say a change has been made.',
    'Use at most 4 tool rounds, then answer.',
    'Never diagnose, never give medical advice, never discuss medication.',
    'If the user mentions self-harm, suicide or being in crisis, stop using tools, respond with empathy, and encourage them to contact local emergency services or a trusted person right now.',
    "Politely decline topics unrelated to the user's wellbeing data.",
    'Final answers: under 150 words, plain text, short "- " bullets allowed, no markdown headings.',
    `Write the final answer in ${languageName}.`,
  ].join('\n')

  const content = await callGeminiRaw({
    system,
    contents: cleaned,
    tools: TOOLS,
    maxOutputTokens: 4000,
    temperature: 0.4,
  })
  if (!content) return res.status(502).json({ error: 'upstream' })

  // Drop any call to a tool we never declared.
  const parts = content.parts.filter((part) => !part.functionCall || TOOL_NAMES.includes(part.functionCall.name))
  if (parts.length === 0) return res.status(502).json({ error: 'upstream' })

  return res.status(200).json({ content: { role: 'model', parts } })
}