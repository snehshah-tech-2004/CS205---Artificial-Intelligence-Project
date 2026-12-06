// Adaptive nudges: a contextual bandit with Thompson sampling.
// Context = how recent mood looks (low / mid / high / unknown).
// Each (context, activity) pair keeps a Beta(a, b) belief about "this helps me".
// Thumbs up adds to a, thumbs down adds to b. Everything stays on this device.

const BANDIT_KEY = 'nudgeBandit'
const PICK_KEY = 'nudgePick'

export const ARMS = [
  { id: 'walk', emoji: '🚶', title: 'Take a 10-minute walk', action: null },
  { id: 'breathe', emoji: '🌬️', title: 'Do a 3-minute breathing exercise', action: 'breathe' },
  { id: 'water', emoji: '💧', title: 'Drink a glass of water', action: 'water' },
  { id: 'journal', emoji: '✍️', title: 'Write one sentence about today', action: null },
  { id: 'friend', emoji: '💬', title: 'Message a friend', action: null },
  { id: 'sunlight', emoji: '🌳', title: 'Get outside for some daylight', action: null },
  { id: 'stretch', emoji: '🧘', title: 'Stretch for 5 minutes', action: null },
  { id: 'winddown', emoji: '🌙', title: 'Screens off 30 minutes before bed', action: null },
]

export const CONTEXTS = {
  low: 'On low-mood days',
  mid: 'On neutral days',
  high: 'On good days',
  unknown: 'Before any mood is logged',
}

export function contextFromMood(mood) {
  if (mood === null || mood === undefined || !Number.isFinite(mood)) return 'unknown'
  if (mood < 2.5) return 'low'
  if (mood < 3.5) return 'mid'
  return 'high'
}

function randn() {
  let u = 0
  let v = 0
  while (u === 0) u = Math.random()
  while (v === 0) v = Math.random()
  return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v)
}

// Marsaglia-Tsang gamma sampler (shape k, scale 1).
function gamma(k) {
  if (k < 1) return gamma(k + 1) * Math.pow(Math.random(), 1 / k)
  const d = k - 1 / 3
  const c = 1 / Math.sqrt(9 * d)
  for (;;) {
    let x
    let v
    do {
      x = randn()
      v = 1 + c * x
    } while (v <= 0)
    v = v * v * v
    const u = Math.random()
    if (u < 1 - 0.0331 * x ** 4 || Math.log(u) < 0.5 * x * x + d * (1 - v + Math.log(v))) return d * v
  }
}

export function sampleBeta(a, b) {
  const x = gamma(a)
  const y = gamma(b)
  return x / (x + y)
}

export function loadBandit() {
  try {
    const saved = JSON.parse(localStorage.getItem(BANDIT_KEY))
    if (saved && typeof saved === 'object' && saved.post && typeof saved.post === 'object') return saved
  } catch {
    /* ignore */
  }
  return { post: {}, log: [] }
}

export function saveBandit(state) {
  try {
    localStorage.setItem(BANDIT_KEY, JSON.stringify(state))
  } catch {
    /* ignore */
  }
}

export function loadPick() {
  try {
    const saved = JSON.parse(localStorage.getItem(PICK_KEY))
    if (saved && typeof saved.date === 'string' && ARMS.some((arm) => arm.id === saved.arm)) return saved
  } catch {
    /* ignore */
  }
  return null
}

export function savePick(pick) {
  try {
    localStorage.setItem(PICK_KEY, JSON.stringify(pick))
  } catch {
    /* ignore */
  }
}

export function posterior(state, ctx, arm) {
  const cell = state.post?.[ctx]?.[arm]
  return { a: cell?.a ?? 1, b: cell?.b ?? 1 }
}

// Thompson sampling: draw one value per activity from its belief and play the highest.
// "Exploring" means the winner was not the activity with the best average so far.
export function choose(state, ctx, exclude = null) {
  const samples = {}
  const means = {}
  let best = null
  let bestMean = null

  ARMS.forEach((arm) => {
    const { a, b } = posterior(state, ctx, arm.id)
    samples[arm.id] = sampleBeta(a, b)
    means[arm.id] = a / (a + b)
    if (bestMean === null || means[arm.id] > means[bestMean]) bestMean = arm.id
    if (arm.id !== exclude && (best === null || samples[arm.id] > samples[best])) best = arm.id
  })

  return { arm: best, samples, exploring: best !== bestMean }
}

export function recordReward(state, ctx, arm, reward, date) {
  const current = posterior(state, ctx, arm)
  const next = {
    post: {
      ...state.post,
      [ctx]: {
        ...(state.post?.[ctx] || {}),
        [arm]: { a: current.a + (reward ? 1 : 0), b: current.b + (reward ? 0 : 1) },
      },
    },
    log: [...(state.log || []), { date, ctx, arm, reward: reward ? 1 : 0 }].slice(-200),
  }
  return next
}