import { dailyAverages, toKey } from './analytics'
import { predict } from './moodModel'

// Shared "predict tomorrow" logic (same inputs the Forecast card uses), so the AI
// Coach tools and the sliders always agree.

export function typicalPlan(model) {
  return {
    sleep: Math.round(model.mu[1] * 2) / 2,
    exercise: Math.round(model.mu[2] / 5) * 5,
    water: Math.round(model.mu[3] * 100),
    calories: Math.round(model.mu[4] * 100),
  }
}

export function forecastFor(bundle, moodEntries, plan = {}) {
  const { model } = bundle
  const typical = typicalPlan(model)
  const used = { ...typical, ...plan }

  const byDay = dailyAverages(moodEntries, 'mood')
  const todayKey = toKey(new Date())
  const lastKey = Object.keys(byDay).filter((key) => !key.includes('NaN')).sort().pop()
  const prevMood = todayKey in byDay ? byDay[todayKey] : lastKey ? byDay[lastKey] : model.ym
  const weekday = new Date(Date.now() + 86400000).getDay()
  const weekend = weekday === 0 || weekday === 6 ? 1 : 0

  const toVector = (p) => [prevMood, p.sleep, p.exercise, p.water / 100, p.calories / 100, weekend]
  const forecast = predict(model, toVector(used))
  const baseline = predict(model, toVector(typical))
  return { forecast, baseline, delta: forecast - baseline, typical, plan: used }
}