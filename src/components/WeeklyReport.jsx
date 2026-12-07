import { useMemo, useState } from 'react'
import { useHealthData } from '../context/HealthDataContext'
import { useLanguage } from '../i18n/LanguageContext'
import { buildSummary } from '../utils/healthSummary'
import { aiErrorKeys, callApi } from '../utils/api'
import { computeWeeklyStats } from '../utils/weeklyStats'
import { MOOD_EMOJI, moodEmoji } from '../utils/moods'
import { useToast } from './Toast'
import { CardHeader, EmptyState } from './Ui'

const W = 1080
const H = 1560
const FONT =
  "'Plus Jakarta Sans','Noto Sans Devanagari','Noto Sans Gujarati','Apple Color Emoji','Segoe UI Emoji','Noto Color Emoji',system-ui,sans-serif"
const ERRORS = { signin: 'wr.errSignin', limit: 'wr.errLimit', generic: 'wr.errGeneric' }

function accentColor(name) {
  const value = getComputedStyle(document.documentElement).getPropertyValue(name).trim()
  const [r, g, b] = value.split(/\s+/).map(Number)
  return { r: r || 99, g: g || 102, b: b || 241 }
}

const rgba = ({ r, g, b }, alpha = 1) => `rgba(${r},${g},${b},${alpha})`

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath()
  ctx.moveTo(x + r, y)
  ctx.arcTo(x + w, y, x + w, y + h, r)
  ctx.arcTo(x + w, y + h, x, y + h, r)
  ctx.arcTo(x, y + h, x, y, r)
  ctx.arcTo(x, y, x + w, y, r)
  ctx.closePath()
}

function wrapLines(ctx, text, maxWidth) {
  const lines = []
  let line = ''
  const push = () => {
    if (line) lines.push(line)
    line = ''
  }

  text.split(' ').forEach((word) => {
    const test = line ? `${line} ${word}` : word
    if (ctx.measureText(test).width <= maxWidth) {
      line = test
      return
    }
    push()
    if (ctx.measureText(word).width <= maxWidth) {
      line = word
      return
    }
    Array.from(word).forEach((char) => {
      if (ctx.measureText(line + char).width > maxWidth) push()
      line += char
    })
  })
  push()
  return lines
}

function drawText(ctx, text, x, y, { size, weight = 500, alpha = 1, maxWidth, maxLines = 1, lineHeight, align = 'left' }) {
  ctx.font = `${weight} ${size}px ${FONT}`
  ctx.fillStyle = `rgba(255,255,255,${alpha})`
  ctx.textAlign = align
  const lines = wrapLines(ctx, text, maxWidth || W).slice(0, maxLines)
  lines.forEach((line, index) => ctx.fillText(line, x, y + index * (lineHeight || size * 1.3)))
  return y + lines.length * (lineHeight || size * 1.3)
}

function drawCard(canvas, { t, stats, ai }) {
  const ctx = canvas.getContext('2d')
  const c500 = accentColor('--accent-500')
  const c700 = accentColor('--accent-700')
  const c900 = accentColor('--accent-900')

  const gradient = ctx.createLinearGradient(0, 0, W, H)
  gradient.addColorStop(0, rgba(c500))
  gradient.addColorStop(0.55, rgba(c700))
  gradient.addColorStop(1, rgba(c900))
  ctx.fillStyle = gradient
  ctx.fillRect(0, 0, W, H)

  ctx.fillStyle = 'rgba(255,255,255,0.08)'
  ctx.beginPath()
  ctx.arc(W - 100, 150, 280, 0, Math.PI * 2)
  ctx.fill()
  ctx.beginPath()
  ctx.arc(100, H - 200, 340, 0, Math.PI * 2)
  ctx.fill()

  drawText(ctx, t('wr.cardTitle'), 80, 140, { size: 60, weight: 800, maxWidth: 920 })
  drawText(ctx, stats.range, 80, 196, { size: 34, alpha: 0.8, maxWidth: 920 })

  ctx.textAlign = 'left'
  ctx.font = `400 150px ${FONT}`
  ctx.fillStyle = '#fff'
  ctx.fillText(stats.avgMood === null ? '🫥' : moodEmoji(stats.avgMood), 80, 400)
  drawText(ctx, stats.avgMood === null ? '—' : `${stats.avgMood.toFixed(1)} / 5`, 290, 350, {
    size: 96,
    weight: 800,
    maxWidth: 700,
  })
  drawText(ctx, t('wr.avgMood'), 290, 410, { size: 34, alpha: 0.85, maxWidth: 700 })

  ctx.fillStyle = 'rgba(255,255,255,0.12)'
  roundRect(ctx, 60, 470, 960, 170, 36)
  ctx.fill()
  const colWidth = 960 / 7
  stats.days.forEach((day, index) => {
    const cx = 60 + colWidth * index + colWidth / 2
    drawText(ctx, day.label, cx, 520, { size: 26, alpha: 0.85, align: 'center', maxWidth: colWidth })
    if (day.mood === null) {
      ctx.fillStyle = 'rgba(255,255,255,0.35)'
      ctx.beginPath()
      ctx.arc(cx, 584, 8, 0, Math.PI * 2)
      ctx.fill()
    } else {
      ctx.font = `400 58px ${FONT}`
      ctx.fillStyle = '#fff'
      ctx.textAlign = 'center'
      ctx.fillText(MOOD_EMOJI[Math.min(5, Math.max(1, Math.round(day.mood)))], cx, 604)
    }
  })

  const tiles = [
    [t('wr.sleep'), stats.avgSleep === null ? '—' : `${stats.avgSleep.toFixed(1)} ${t('unit.h')}`],
    [t('wr.water'), `${stats.waterGoalDays}/7`],
    [t('wr.workouts'), `${stats.workoutDays}`],
    [t('wr.streak'), `${stats.streak}`],
  ]
  tiles.forEach(([label, value], index) => {
    const x = 80 + (index % 2) * 470
    const y = 670 + Math.floor(index / 2) * 140
    ctx.fillStyle = 'rgba(255,255,255,0.14)'
    roundRect(ctx, x, y, 450, 120, 30)
    ctx.fill()
    drawText(ctx, label, x + 28, y + 44, { size: 26, alpha: 0.8, maxWidth: 400 })
    drawText(ctx, value, x + 28, y + 98, { size: 50, weight: 800, maxWidth: 400 })
  })

  let y = 1000
  if (ai) {
    y = drawText(ctx, ai.headline, 80, y, { size: 40, weight: 800, maxWidth: 920, maxLines: 2, lineHeight: 50 })
    y += 20
    ai.highlights.forEach((text) => {
      y = drawText(ctx, `• ${text}`, 80, y, { size: 28, alpha: 0.92, maxWidth: 920, maxLines: 2, lineHeight: 38 })
      y += 10
    })
    y += 18
    y = drawText(ctx, t('wr.tip'), 80, y, { size: 24, weight: 700, alpha: 0.7, maxWidth: 920 })
    drawText(ctx, ai.tip, 80, y + 6, { size: 28, alpha: 0.92, maxWidth: 920, maxLines: 2, lineHeight: 38 })
  }

  drawText(ctx, t('app.title'), W / 2, H - 70, { size: 30, weight: 700, alpha: 0.85, align: 'center', maxWidth: 920 })
}

async function renderBlob(data) {
  try {
    await document.fonts.ready
    const sample = [data.ai?.headline, ...(data.ai?.highlights || []), data.ai?.tip].filter(Boolean).join(' ')
    await document.fonts.load(`700 40px ${FONT}`, sample || 'Aa')
  } catch {
    /* fonts are optional for the export */
  }

  const canvas = document.createElement('canvas')
  canvas.width = W
  canvas.height = H
  drawCard(canvas, data)
  return new Promise((resolve) => canvas.toBlob(resolve, 'image/png'))
}

function WeeklyReport() {
  const { t, language, locale } = useLanguage()
  const toast = useToast()
  const health = useHealthData()
  const { moodEntries, sleepEntries, waterEntries, waterGoal, exerciseEntries, mealEntries, doseLogs } = health
  const [ai, setAi] = useState(null)
  const [status, setStatus] = useState('idle')
  const [errorKey, setErrorKey] = useState('')
  const [busy, setBusy] = useState(false)

  const stats = useMemo(
    () => computeWeeklyStats(health, locale),
    [moodEntries, sleepEntries, waterEntries, waterGoal, exerciseEntries, mealEntries, doseLogs, locale]
  )

  const generate = async () => {
    const summary = buildSummary(health, 7)
    if (!summary) {
      setErrorKey('wr.errNoData')
      setStatus('error')
      return
    }

    setStatus('loading')
    setErrorKey('')
    try {
      const data = await callApi('/api/report', { summary, language })
      setAi({ headline: data.headline, highlights: data.highlights, tip: data.tip })
      setStatus('done')
    } catch (err) {
      setErrorKey(aiErrorKeys[err.kind] || ERRORS[err.kind] || 'wr.errGeneric')
      setStatus('error')
    }
  }

  const fileName = () => `weekly-report-${new Date().toISOString().slice(0, 10)}.png`

  const download = (blob) => {
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = fileName()
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
    setTimeout(() => URL.revokeObjectURL(url), 1000)
  }

  const exportImage = async (shareIt) => {
    setBusy(true)
    try {
      const blob = await renderBlob({ t, stats, ai })
      if (!blob) throw new Error('blob')

      if (shareIt) {
        const file = new File([blob], fileName(), { type: 'image/png' })
        if (navigator.canShare?.({ files: [file] })) {
          await navigator.share({ files: [file], text: t('wr.shareText') })
          return
        }
      }
      download(blob)
      toast(t('wr.saved'))
    } catch (err) {
      if (err.name !== 'AbortError') toast(t('wr.failed'))
    } finally {
      setBusy(false)
    }
  }

  if (stats.loggedDays === 0) {
    return (
      <div className="card">
        <CardHeader emoji="📅" title={t('wr.title')} subtitle={t('wr.subtitle')} />
        <EmptyState emoji="🫥" text={t('wr.empty')} />
      </div>
    )
  }

  const tiles = [
    { label: t('wr.sleep'), value: stats.avgSleep === null ? '—' : `${stats.avgSleep.toFixed(1)} ${t('unit.h')}` },
    { label: t('wr.water'), value: `${stats.waterGoalDays}/7` },
    { label: t('wr.workouts'), value: `${stats.workoutDays}` },
    { label: t('wr.streak'), value: `${stats.streak}` },
  ]

  return (
    <div className="card">
      <CardHeader emoji="📅" title={t('wr.title')} subtitle={t('wr.subtitle')} />

      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-indigo-500 via-indigo-600 to-indigo-800 p-5 text-white sm:p-6">
        <div className="pointer-events-none absolute -right-12 -top-12 h-48 w-48 rounded-full bg-white/10 blur-2xl" />

        <div className="relative">
          <h3 className="text-xl font-extrabold">{t('wr.cardTitle')}</h3>
          <p className="text-sm text-white/80">{stats.range}</p>

          <div className="mt-4 flex items-center gap-4">
            <span aria-hidden="true" className="text-6xl">
              {stats.avgMood === null ? '🫥' : moodEmoji(stats.avgMood)}
            </span>
            <div>
              <p className="text-4xl font-extrabold">{stats.avgMood === null ? '—' : `${stats.avgMood.toFixed(1)} / 5`}</p>
              <p className="text-sm text-white/85">{t('wr.avgMood')}</p>
            </div>
          </div>

          <div className="mt-5 grid grid-cols-7 gap-1 rounded-2xl bg-white/12 p-3">
            {stats.days.map((day) => (
              <div key={day.key} className="min-w-0 text-center">
                <p className="truncate text-[11px] font-semibold text-white/85">{day.label}</p>
                <p className="mt-1 text-xl leading-none">
                  {day.mood === null ? (
                    <span className="inline-block h-2 w-2 rounded-full bg-white/40" />
                  ) : (
                    MOOD_EMOJI[Math.min(5, Math.max(1, Math.round(day.mood)))]
                  )}
                </p>
              </div>
            ))}
          </div>

          <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-4">
            {tiles.map((tile) => (
              <div key={tile.label} className="min-w-0 rounded-2xl bg-white/15 p-3">
                <p className="truncate text-xs font-medium text-white/80">{tile.label}</p>
                <p className="text-xl font-extrabold">{tile.value}</p>
              </div>
            ))}
          </div>

          {ai && (
            <div className="mt-5 border-t border-white/20 pt-4">
              <p className="break-words text-lg font-extrabold">{ai.headline}</p>
              <ul className="mt-2 space-y-1.5 text-sm text-white/90">
                {ai.highlights.map((item, index) => (
                  <li key={index} className="break-words">• {item}</li>
                ))}
              </ul>
              <p className="mt-3 text-xs font-bold uppercase tracking-wide text-white/70">{t('wr.tip')}</p>
              <p className="break-words text-sm text-white/90">{ai.tip}</p>
            </div>
          )}
        </div>
      </div>

      <div className="mt-4 flex flex-wrap gap-2">
        <button type="button" onClick={generate} disabled={status === 'loading'} className="btn-primary">
          {ai ? t('wr.regenerate') : t('wr.generate')}
        </button>
        <button type="button" onClick={() => exportImage(false)} disabled={busy} className="btn-ghost">
          {t('wr.download')}
        </button>
        <button type="button" onClick={() => exportImage(true)} disabled={busy} className="btn-ghost">
          {t('wr.share')}
        </button>
      </div>

      {status === 'loading' && (
        <p aria-live="polite" className="mt-3 text-sm text-gray-600 dark:text-gray-300">
          {t('wr.loading')}
        </p>
      )}
      {status === 'error' && (
        <p role="alert" className="mt-3 text-sm text-amber-700 dark:text-amber-300">
          {t(errorKey)}
        </p>
      )}

      <p className="mt-4 text-xs text-gray-500 dark:text-gray-400">{t('wr.privacy')}</p>
      <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">{t('wr.disclaimer')}</p>
    </div>
  )
}

export default WeeklyReport