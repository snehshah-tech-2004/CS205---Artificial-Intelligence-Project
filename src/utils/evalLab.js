import { FEATURES, MIN_ROWS, buildDataset, predict, trainModel } from './moodModel'

// Honest evaluation of the on-device mood model:
//  - walk-forward backtest (train on the past only, predict the next day)
//  - comparison with three naive baselines
//  - 80% prediction intervals built only from earlier errors, with measured coverage
//  - permutation feature importance on a held-out 30% of days

export const MIN_BACKTEST_TRAIN = Math.max(MIN_ROWS, 20)
export const MIN_BACKTEST_TEST = 5
const Z80 = 1.2816

const avg = (list) => list.reduce((sum, value) => sum + value, 0) / list.length
const std = (list) => {
  const m = avg(list)
  return Math.sqrt(avg(list.map((value) => (value - m) ** 2)))
}
const maeOf = (steps, key) => avg(steps.map((step) => Math.abs(step[key] - step.y)))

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

const columnMeans = (rows) =>
  FEATURES.map((_, j) => {
    const values = rows.map((row) => row.x[j]).filter((value) => value !== null)
    return values.length ? avg(values) : 0
  })
const fill = (x, means) => x.map((value, j) => (value === null ? means[j] : value))

export function runBacktest(health) {
  const rows = buildDataset(health)
  const start = MIN_BACKTEST_TRAIN
  if (rows.length < start + MIN_BACKTEST_TEST) {
    return { ok: false, have: rows.length, need: start + MIN_BACKTEST_TEST }
  }

  // Refit less often on long histories so the lab stays fast on a phone.
  const refitEvery = Math.max(1, Math.ceil((rows.length - start) / 30))
  const steps = []
  let bundle = null
  let means = null

  for (let i = start; i < rows.length; i += 1) {
    const train = rows.slice(0, i)
    if (!bundle || (i - start) % refitEvery === 0) {
      bundle = trainModel(train)
      means = columnMeans(train)
    }
    if (!bundle) continue
    steps.push({
      key: rows[i].key,
      y: rows[i].y,
      model: predict(bundle.model, fill(rows[i].x, means)),
      persistence: rows[i].x[0],
      rolling7: avg(train.slice(-7).map((row) => row.y)),
      mean: avg(train.map((row) => row.y)),
    })
  }
  if (steps.length < MIN_BACKTEST_TEST) return { ok: false, have: rows.length, need: start + MIN_BACKTEST_TEST }

  // Prediction intervals use only errors that were already known at that point.
  const residuals = []
  let covered = 0
  let counted = 0
  steps.forEach((step) => {
    if (residuals.length >= 5) {
      const sigma = std(residuals)
      step.lo = Math.max(1, step.model - Z80 * sigma)
      step.hi = Math.min(5, step.model + Z80 * sigma)
      counted += 1
      if (step.y >= step.lo && step.y <= step.hi) covered += 1
    }
    residuals.push(step.y - step.model)
  })

  const mae = {
    model: maeOf(steps, 'model'),
    persistence: maeOf(steps, 'persistence'),
    rolling7: maeOf(steps, 'rolling7'),
    mean: maeOf(steps, 'mean'),
  }
  const bestBaseline = Math.min(mae.persistence, mae.rolling7, mae.mean)
  const improvement = bestBaseline > 0 ? (bestBaseline - mae.model) / bestBaseline : 0
  const rmse = Math.sqrt(avg(steps.map((step) => (step.model - step.y) ** 2)))

  // Calibration: split the predictions into three equal groups, lowest to highest.
  const sorted = [...steps].sort((a, b) => a.model - b.model)
  const size = Math.ceil(sorted.length / 3)
  const calibration = [0, 1, 2]
    .map((k) => sorted.slice(k * size, (k + 1) * size))
    .filter((group) => group.length)
    .map((group) => ({
      n: group.length,
      predicted: avg(group.map((step) => step.model)),
      actual: avg(group.map((step) => step.y)),
    }))

  // Permutation importance on a held-out 30% (model trained on the first 70%).
  let importance = []
  let holdout = 0
  const split = Math.floor(rows.length * 0.7)
  if (split >= MIN_ROWS && rows.length - split >= MIN_BACKTEST_TEST) {
    const trainRows = rows.slice(0, split)
    const holdBundle = trainModel(trainRows)
    if (holdBundle) {
      const trainMeans = columnMeans(trainRows)
      const test = rows.slice(split).map((row) => ({ x: fill(row.x, trainMeans), y: row.y }))
      holdout = test.length
      const base = avg(test.map((row) => Math.abs(predict(holdBundle.model, row.x) - row.y)))
      const random = rng(205)
      const repeats = 25

      importance = FEATURES.map((name, j) => {
        let total = 0
        for (let rep = 0; rep < repeats; rep += 1) {
          const column = test.map((row) => row.x[j])
          for (let i = column.length - 1; i > 0; i -= 1) {
            const k = Math.floor(random() * (i + 1))
            ;[column[i], column[k]] = [column[k], column[i]]
          }
          total += avg(
            test.map((row, i) => {
              const x = row.x.slice()
              x[j] = column[i]
              return Math.abs(predict(holdBundle.model, x) - row.y)
            })
          )
        }
        return { name, increase: total / repeats - base }
      }).sort((a, b) => b.increase - a.increase)
    }
  }

  return {
    ok: true,
    days: rows.length,
    steps: steps.length,
    refitEvery,
    mae,
    bestBaseline,
    improvement,
    rmse,
    coverage: counted ? covered / counted : null,
    counted,
    nominal: 0.8,
    calibration,
    importance,
    holdout,
    series: steps.slice(-40).map((step) => ({
      label: step.key.slice(5).replace('-', '/'),
      actual: Number(step.y.toFixed(2)),
      predicted: Number(step.model.toFixed(2)),
      lo: step.lo === undefined ? null : Number(step.lo.toFixed(2)),
      hi: step.hi === undefined ? null : Number(step.hi.toFixed(2)),
    })),
  }
}