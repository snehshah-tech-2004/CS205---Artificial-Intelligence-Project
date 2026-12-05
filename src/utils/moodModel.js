import { useMemo } from 'react'
import { useHealthData } from '../context/HealthDataContext'
import { dailyAverages, toKey } from './analytics'
import { dailySums } from './drivers'

export const FEATURES = ['prevMood', 'sleep', 'exercise', 'water', 'calories', 'weekend']
export const MIN_ROWS = 14
const LAMBDAS = [0.5, 2, 8, 32]

const avg = (list) => list.reduce((sum, value) => sum + value, 0) / list.length
const clamp = (value) => Math.min(5, Math.max(1, value))

function addDays(key, delta) {
  const [y, m, d] = key.split('-').map(Number)
  return toKey(new Date(y, m - 1, d + delta))
}

// One row per day that has a mood AND a mood on the previous day.
export function buildDataset({ moodEntries, sleepEntries, waterEntries, exerciseEntries, mealEntries, waterGoal, calorieGoal }) {
  const mood = dailyAverages(moodEntries, 'mood')
  const sleep = dailySums(sleepEntries, 'hours')
  const water = dailySums(waterEntries, 'ml')
  const exercise = dailySums(exerciseEntries, 'duration')
  const calories = dailySums(mealEntries, 'calories')

  const rows = []
  Object.keys(mood)
    .filter((key) => !key.includes('NaN'))
    .sort()
    .forEach((key) => {
      const prevKey = addDays(key, -1)
      if (!(prevKey in mood)) return
      const [y, m, d] = key.split('-').map(Number)
      const weekday = new Date(y, m - 1, d).getDay()
      rows.push({
        key,
        y: mood[key],
        x: [
          mood[prevKey],
          key in sleep ? Math.min(14, sleep[key]) : null,
          Math.min(180, exercise[key] || 0),
          key in water ? Math.min(2, water[key] / waterGoal) : null,
          key in calories ? Math.min(2, calories[key] / calorieGoal) : null,
          weekday === 0 || weekday === 6 ? 1 : 0,
        ],
      })
    })
  return rows
}

// Gauss-Jordan elimination with partial pivoting.
function solve(A, b) {
  const n = b.length
  const M = A.map((row, i) => [...row, b[i]])
  for (let col = 0; col < n; col += 1) {
    let pivot = col
    for (let row = col + 1; row < n; row += 1) if (Math.abs(M[row][col]) > Math.abs(M[pivot][col])) pivot = row
    ;[M[col], M[pivot]] = [M[pivot], M[col]]
    const div = M[col][col] || 1e-12
    for (let j = col; j <= n; j += 1) M[col][j] /= div
    for (let row = 0; row < n; row += 1) {
      if (row === col) continue
      const factor = M[row][col]
      for (let j = col; j <= n; j += 1) M[row][j] -= factor * M[col][j]
    }
  }
  return M.map((row) => row[n])
}

// Ridge regression on standardized features: w = (ZtZ + lambda*I)^-1 Zt(y - mean(y))
function fit(X, y, lambda) {
  const n = X.length
  const d = X[0].length
  const mu = Array(d).fill(0)
  const sd = Array(d).fill(1)
  for (let j = 0; j < d; j += 1) {
    mu[j] = avg(X.map((row) => row[j]))
    const variance = avg(X.map((row) => (row[j] - mu[j]) ** 2))
    sd[j] = Math.sqrt(variance) || 1
  }
  const Z = X.map((row) => row.map((value, j) => (value - mu[j]) / sd[j]))
  const ym = avg(y)

  const A = Array.from({ length: d }, () => Array(d).fill(0))
  const b = Array(d).fill(0)
  for (let i = 0; i < n; i += 1) {
    for (let j = 0; j < d; j += 1) {
      b[j] += Z[i][j] * (y[i] - ym)
      for (let k = 0; k < d; k += 1) A[j][k] += Z[i][j] * Z[i][k]
    }
  }
  for (let j = 0; j < d; j += 1) A[j][j] += lambda

  return { w: solve(A, b), mu, sd, ym }
}

function predictRaw(model, x) {
  let sum = model.ym
  for (let j = 0; j < x.length; j += 1) sum += model.w[j] * ((x[j] - model.mu[j]) / model.sd[j])
  return sum
}

export function predict(model, x) {
  return clamp(predictRaw(model, x))
}

// Leave-one-out cross-validation (the scaler is re-fitted inside every fold).
function leaveOneOut(X, y, lambda) {
  const n = X.length
  const preds = []
  let abs = 0
  let baseAbs = 0
  for (let i = 0; i < n; i += 1) {
    const trainX = X.filter((_, k) => k !== i)
    const trainY = y.filter((_, k) => k !== i)
    const model = fit(trainX, trainY, lambda)
    const p = predict(model, X[i])
    preds.push(p)
    abs += Math.abs(p - y[i])
    baseAbs += Math.abs(clamp(model.ym) - y[i])
  }
  return { mae: abs / n, baseMae: baseAbs / n, preds }
}

export const SCALE = { prevMood: 1, sleep: 1, exercise: 30, water: 0.25, calories: 0.25, weekend: 1 }

export function trainModel(rows) {
  if (rows.length < MIN_ROWS) return null

  // Missing habit values are imputed with the column mean (never with the target).
  const d = FEATURES.length
  const means = Array.from({ length: d }, (_, j) => {
    const values = rows.map((row) => row.x[j]).filter((value) => value !== null)
    return values.length ? avg(values) : 0
  })
  const X = rows.map((row) => row.x.map((value, j) => (value === null ? means[j] : value)))
  const y = rows.map((row) => row.y)

  let best = null
  LAMBDAS.forEach((lambda) => {
    const result = leaveOneOut(X, y, lambda)
    if (!best || result.mae < best.mae) best = { lambda, ...result }
  })

  const model = fit(X, y, best.lambda)
  const improvement = best.baseMae > 0 ? (best.baseMae - best.mae) / best.baseMae : 0
  const verdict = rows.length >= 21 && improvement >= 0.08 ? 'reliable' : improvement > 0 ? 'weak' : 'none'

  return {
    model,
    lambda: best.lambda,
    n: rows.length,
    mae: best.mae,
    baseMae: best.baseMae,
    improvement,
    verdict,
    preds: best.preds,
    rows,
    effects: FEATURES.map((name, j) => ({ name, effect: (model.w[j] / model.sd[j]) * SCALE[name] })),
  }
}

export function useMoodModel() {
  const health = useHealthData()
  const { moodEntries, sleepEntries, waterEntries, waterGoal, exerciseEntries, mealEntries, calorieGoal } = health
  return useMemo(
    () => trainModel(buildDataset(health)),
    [moodEntries, sleepEntries, waterEntries, waterGoal, exerciseEntries, mealEntries, calorieGoal]
  )
}