import { dailyAverages, dayNumber, toKey } from './analytics'
import { dailySums } from './drivers'

// N-of-1 experiments: a 14-day randomized self-experiment.
// Days are randomly assigned to "treatment" or "usual" (7 each). Afterwards the
// mood difference is reported with a 95% confidence interval (Welch) and a
// permutation test. The headline comparison is by ASSIGNED group (intention to
// treat); a second line shows what actually happened.

const KEY = 'experiments'
export const DAYS = 14

export const FACTORS = [
  {
    id: 'sleep',
    emoji: '😴',
    title: 'Sleep 7.5+ hours',
    lag: 1,
    treat: 'Aim for 7.5+ hours of sleep tonight',
    control: 'Sleep as usual tonight',
    needs: 'sleep',
    treated: ({ sleep }) => (sleep === undefined ? null : sleep >= 7.5),
  },
  {
    id: 'exercise',
    emoji: '🏃',
    title: 'Exercise 20+ minutes',
    lag: 0,
    treat: 'Exercise for 20+ minutes today',
    control: 'No planned exercise today',
    needs: 'exercise',
    treated: ({ exercise }) => exercise >= 20,
  },
  {
    id: 'water',
    emoji: '💧',
    title: 'Hit the water goal',
    lag: 0,
    treat: 'Drink up to your water goal today',
    control: 'Drink as usual today',
    needs: 'water',
    treated: ({ water, waterGoal }) => water >= waterGoal,
  },
]

export const factorById = (id) => FACTORS.find((factor) => factor.id === id)

export function addDays(key, delta) {
  const [y, m, d] = key.split('-').map(Number)
  return toKey(new Date(y, m - 1, d + delta))
}

export function loadExperiments() {
  try {
    const saved = JSON.parse(localStorage.getItem(KEY))
    if (Array.isArray(saved)) {
      return saved.filter(
        (exp) => exp && factorById(exp.factor) && Array.isArray(exp.dates) && Array.isArray(exp.assign)
      )
    }
  } catch {
    /* ignore */
  }
  return []
}

export function saveExperiments(list) {
  try {
    localStorage.setItem(KEY, JSON.stringify(list))
  } catch {
    /* ignore */
  }
}

// Balanced random assignment: exactly half the days are treatment days.
export function createExperiment(factorId, todayKey) {
  const factor = factorById(factorId)
  const first = factor.lag === 1 ? addDays(todayKey, 1) : todayKey
  const dates = Array.from({ length: DAYS }, (_, i) => addDays(first, i))
  const assign = Array.from({ length: DAYS }, (_, i) => (i < DAYS / 2 ? 1 : 0))
  for (let i = assign.length - 1; i > 0; i -= 1) {
    const k = Math.floor(Math.random() * (i + 1))
    ;[assign[i], assign[k]] = [assign[k], assign[i]]
  }
  return { id: Date.now(), factor: factorId, dates, assign, status: 'running', startedOn: todayKey }
}

// What the user should do next. For lag-1 factors ("tonight") the instruction belongs
// to tomorrow's outcome date.
export function nextInstruction(exp, todayKey) {
  const factor = factorById(exp.factor)
  const target = factor.lag === 1 ? addDays(todayKey, 1) : todayKey
  const index = exp.dates.indexOf(target)
  if (index === -1) return null
  const treat = exp.assign[index] === 1
  return { key: target, treat, text: treat ? factor.treat : factor.control }
}

export function progressOf(exp, todayKey) {
  const last = exp.dates[exp.dates.length - 1]
  const done = dayNumber(todayKey) > dayNumber(last)
  const passed = exp.dates.filter((key) => dayNumber(key) <= dayNumber(todayKey)).length
  return { done, passed: Math.min(DAYS, passed) }
}

// ---------- statistics ----------

const mean = (list) => list.reduce((sum, value) => sum + value, 0) / list.length
const variance = (list) => {
  const m = mean(list)
  return list.reduce((sum, value) => sum + (value - m) ** 2, 0) / (list.length - 1)
}

const T_TABLE = [[1, 12.71], [2, 4.3], [3, 3.18], [4, 2.78], [5, 2.57], [6, 2.45], [7, 2.36], [8, 2.31],
  [9, 2.26], [10, 2.23], [12, 2.18], [15, 2.13], [20, 2.09], [30, 2.04], [60, 2.0]]
function tCrit(df) {
  if (df >= 120) return 1.98
  let value = T_TABLE[0][1]
  T_TABLE.forEach(([d, t]) => {
    if (df >= d) value = t
  })
  return value
}

function rng(seed) {
  let a = seed >>> 0
  return () => {
    a += 0x6d2b79f5
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

function permutationP(a, b, rounds = 3000) {
  const observed = Math.abs(mean(a) - mean(b))
  const all = [...a, ...b]
  const random = rng(205)
  let extreme = 0
  for (let r = 0; r < rounds; r += 1) {
    for (let i = all.length - 1; i > 0; i -= 1) {
      const k = Math.floor(random() * (i + 1))
      ;[all[i], all[k]] = [all[k], all[i]]
    }
    if (Math.abs(mean(all.slice(0, a.length)) - mean(all.slice(a.length))) >= observed - 1e-12) extreme += 1
  }
  return (extreme + 1) / (rounds + 1)
}

export const MIN_PER_GROUP = 4

function compare(treat, control) {
  const n1 = treat.length
  const n2 = control.length
  if (n1 < MIN_PER_GROUP || n2 < MIN_PER_GROUP) return { ready: false, n1, n2 }

  const diff = mean(treat) - mean(control)
  const v1 = variance(treat)
  const v2 = variance(control)
  const se = Math.sqrt(v1 / n1 + v2 / n2)
  const df = se === 0 ? n1 + n2 - 2 : (v1 / n1 + v2 / n2) ** 2 / ((v1 / n1) ** 2 / (n1 - 1) + (v2 / n2) ** 2 / (n2 - 1))
  const margin = tCrit(df) * se
  const pooled = Math.sqrt(((n1 - 1) * v1 + (n2 - 1) * v2) / (n1 + n2 - 2))

  return {
    ready: true,
    n1,
    n2,
    meanTreat: mean(treat),
    meanControl: mean(control),
    diff,
    ci: [diff - margin, diff + margin],
    d: pooled > 0 ? diff / pooled : null,
    p: permutationP(treat, control),
  }
}

export function analyze(exp, health) {
  const factor = factorById(exp.factor)
  const mood = dailyAverages(health.moodEntries, 'mood')
  const sums = {
    sleep: dailySums(health.sleepEntries, 'hours'),
    exercise: dailySums(health.exerciseEntries, 'duration'),
    water: dailySums(health.waterEntries, 'ml'),
  }

  const rows = []
  exp.dates.forEach((key, i) => {
    if (!(key in mood)) return
    const actual = factor.treated({
      sleep: sums.sleep[key],
      exercise: sums.exercise[key] || 0,
      water: sums.water[key] || 0,
      waterGoal: health.waterGoal,
    })
    if (actual === null) return
    rows.push({ key, y: mood[key], assigned: exp.assign[i], actual: actual ? 1 : 0 })
  })

  const group = (field, value) => rows.filter((row) => row[field] === value).map((row) => row.y)
  const followed = rows.filter((row) => row.assigned === row.actual).length

  return {
    days: rows.length,
    adherence: rows.length ? followed / rows.length : null,
    itt: compare(group('assigned', 1), group('assigned', 0)),
    pp: compare(group('actual', 1), group('actual', 0)),
  }
}

export function verdict(result) {
  if (!result.ready) return 'Not enough days yet. Log your mood daily; each group needs at least 4 days.'
  const clear = (result.ci[0] > 0 || result.ci[1] < 0) && result.p < 0.05
  if (clear) {
    return result.diff > 0
      ? 'Mood was higher on treatment days, and the difference is unlikely to be chance.'
      : 'Mood was lower on treatment days, and the difference is unlikely to be chance.'
  }
  return 'No clear effect detected yet. The difference could easily be chance with this few days.'
}