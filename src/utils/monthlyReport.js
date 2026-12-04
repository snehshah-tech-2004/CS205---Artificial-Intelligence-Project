import { dailyAverages } from './analytics'
import { dailySums } from './drivers'
import { MOOD_EMOJI, moodEmoji } from './moods'
import { moodColor } from './moodColors'
import { TAG_EMOJI } from './tags'

const pad = (n) => String(n).padStart(2, '0')
const esc = (value) =>
  String(value).replace(/[&<>"']/g, (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char])

// Returns 'ok', 'blocked' (pop-up blocked) or 'invalid'.
export function openMonthlyReport({ health, month, includeNotes, locale, t }) {
  const [year, mon] = String(month).split('-').map(Number)
  if (!year || !mon) return 'invalid'

  const prefix = `${year}-${pad(mon)}-`
  const daysInMonth = new Date(year, mon, 0).getDate()
  const { moodEntries, sleepEntries, waterEntries, waterGoal, exerciseEntries, mealEntries } = health

  const inMonth = (entry) => {
    if (typeof entry.date !== 'string') return false
    const [m, , y] = entry.date.split('/').map(Number)
    return y === year && m === mon
  }

  const moodByDay = dailyAverages(moodEntries, 'mood')
  const sleepByDay = dailySums(sleepEntries, 'hours')
  const waterByDay = dailySums(waterEntries, 'ml')
  const exerciseByDay = dailySums(exerciseEntries, 'duration')
  const calorieByDay = dailySums(mealEntries, 'calories')

  const dayKeys = Array.from({ length: daysInMonth }, (_, i) => `${prefix}${pad(i + 1)}`)
  const moodDays = dayKeys.filter((key) => key in moodByDay)
  const avgMood = moodDays.length ? moodDays.reduce((sum, key) => sum + moodByDay[key], 0) / moodDays.length : null

  let best = null
  let lowest = null
  moodDays.forEach((key) => {
    if (!best || moodByDay[key] > moodByDay[best]) best = key
    if (!lowest || moodByDay[key] < moodByDay[lowest]) lowest = key
  })

  const sleepDays = dayKeys.filter((key) => key in sleepByDay)
  const avgSleep = sleepDays.length ? sleepDays.reduce((sum, key) => sum + sleepByDay[key], 0) / sleepDays.length : null
  const waterDays = dayKeys.filter((key) => (waterByDay[key] || 0) >= waterGoal).length
  const workoutKeys = dayKeys.filter((key) => key in exerciseByDay)
  const exerciseMinutes = workoutKeys.reduce((sum, key) => sum + exerciseByDay[key], 0)
  const calorieKeys = dayKeys.filter((key) => key in calorieByDay)
  const avgCalories = calorieKeys.length ? calorieKeys.reduce((sum, key) => sum + calorieByDay[key], 0) / calorieKeys.length : null

  const counts = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 }
  moodDays.forEach((key) => {
    counts[Math.min(5, Math.max(1, Math.round(moodByDay[key])))] += 1
  })

  const monthMoods = moodEntries.filter(inMonth)
  const tagCounts = {}
  monthMoods.forEach((entry) => {
    if (Array.isArray(entry.tags)) entry.tags.forEach((id) => (tagCounts[id] = (tagCounts[id] || 0) + 1))
  })
  const topTags = Object.entries(tagCounts)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 6)

  const monthLabel = new Date(year, mon - 1, 1).toLocaleDateString(locale, { month: 'long', year: 'numeric' })
  const dayLabel = (key) => {
    if (!key) return '—'
    const [y, m, d] = key.split('-').map(Number)
    return new Date(y, m - 1, d).toLocaleDateString(locale, { weekday: 'short', month: 'short', day: 'numeric' })
  }

  const stats = [
    [t('report.daysLogged'), `${moodDays.length} / ${daysInMonth}`],
    [t('report.avgMood'), avgMood === null ? '—' : `${moodEmoji(avgMood)} ${avgMood.toFixed(1)} / 5`],
    [t('report.bestDay'), best ? `${dayLabel(best)} (${moodByDay[best].toFixed(1)})` : '—'],
    [t('report.lowestDay'), lowest ? `${dayLabel(lowest)} (${moodByDay[lowest].toFixed(1)})` : '—'],
    [t('report.avgSleep'), avgSleep === null ? '—' : `${avgSleep.toFixed(1)} ${t('unit.h')}`],
    [t('report.waterDays'), `${waterDays}`],
    [t('report.workoutDays'), `${workoutKeys.length}`],
    [t('report.exerciseMinutes'), `${Math.round(exerciseMinutes)}`],
    [t('report.avgCalories'), avgCalories === null ? '—' : `${Math.round(avgCalories)}`],
  ]

  const bars = dayKeys
    .map((key) => {
      const mood = moodByDay[key]
      const height = mood ? Math.round((mood / 5) * 100) : 0
      return `<div class="bar"><div class="fill" style="height:${height}%;background:${mood ? moodColor(mood) : '#e5e7eb'}"></div></div>`
    })
    .join('')
  const labels = dayKeys.map((_, i) => `<span>${i + 1}</span>`).join('')

  const distribution = [5, 4, 3, 2, 1]
    .map((mood) => `<li>${MOOD_EMOJI[mood]} ${esc(t(`mood.label.${mood}`))}: <strong>${counts[mood]}</strong></li>`)
    .join('')

  const tagsHtml = topTags.length
    ? `<ul class="tags">${topTags.map(([id, n]) => `<li>${TAG_EMOJI[id] || ''} ${esc(t(`tag.${id}`))} <strong>×${n}</strong></li>`).join('')}</ul>`
    : ''

  const noteEntries = includeNotes
    ? monthMoods
        .filter((entry) => typeof entry.note === 'string' && entry.note.trim())
        .sort((a, b) => a.id - b.id)
    : []
  const notesHtml = noteEntries.length
    ? `<h2>${esc(t('report.notes'))}</h2><ul class="notes">${noteEntries
        .map(
          (entry) =>
            `<li><strong>${esc(entry.date)} ${esc(entry.time || '')}</strong> ${MOOD_EMOJI[entry.mood] || ''} — ${esc(entry.note)}</li>`
        )
        .join('')}</ul>`
    : ''

  const empty = moodDays.length === 0 && sleepDays.length === 0 && workoutKeys.length === 0 && calorieKeys.length === 0

  const html = `<!doctype html>
<html lang="${esc(locale)}">
<head>
<meta charset="utf-8">
<title>${esc(t('report.title'))} – ${esc(monthLabel)}</title>
<style>
  *{box-sizing:border-box}
  body{font-family:'Plus Jakarta Sans','Noto Sans Devanagari','Noto Sans Gujarati',system-ui,-apple-system,'Segoe UI',sans-serif;color:#111827;margin:0;padding:32px;max-width:820px;margin:0 auto;line-height:1.45}
  h1{font-size:26px;margin:0 0 4px}
  h2{font-size:16px;margin:28px 0 10px;border-bottom:1px solid #e5e7eb;padding-bottom:6px}
  .sub{color:#6b7280;font-size:13px;margin:0 0 20px;text-transform:capitalize}
  .grid{display:grid;grid-template-columns:repeat(3,1fr);gap:10px}
  .stat{border:1px solid #e5e7eb;border-radius:12px;padding:10px 12px}
  .stat span{display:block;font-size:11px;color:#6b7280;font-weight:600}
  .stat strong{font-size:16px}
  .chart{display:flex;gap:3px;align-items:flex-end;height:140px;border-bottom:1px solid #d1d5db}
  .bar{flex:1;height:100%;display:flex;flex-direction:column;justify-content:flex-end}
  .fill{width:100%;border-radius:3px 3px 0 0;min-height:2px}
  .labels{display:flex;gap:3px;margin-top:3px}
  .labels span{flex:1;text-align:center;font-size:8px;color:#6b7280}
  ul{padding-left:18px;margin:8px 0}
  .tags{display:flex;flex-wrap:wrap;gap:8px;list-style:none;padding:0}
  .tags li{border:1px solid #e5e7eb;border-radius:999px;padding:4px 12px;font-size:13px}
  .notes li{margin-bottom:8px;font-size:13px}
  .footer{margin-top:32px;font-size:11px;color:#6b7280}
  button{margin-bottom:16px;padding:10px 18px;border-radius:10px;border:0;background:#4f46e5;color:#fff;font-weight:700;font-size:14px;cursor:pointer}
  @media print{button{display:none}body{padding:0}}
</style>
</head>
<body>
<button onclick="window.print()">${esc(t('report.print'))}</button>
<h1>${esc(t('report.title'))}</h1>
<p class="sub">${esc(monthLabel)} · ${esc(t('report.generated', { date: new Date().toLocaleDateString(locale) }))}</p>
${
  empty
    ? `<p>${esc(t('report.empty'))}</p>`
    : `<div class="grid">${stats.map(([label, value]) => `<div class="stat"><span>${esc(label)}</span><strong>${esc(value)}</strong></div>`).join('')}</div>
<h2>${esc(t('report.moodByDay'))}</h2>
<div class="chart">${bars}</div>
<div class="labels">${labels}</div>
<h2>${esc(t('report.distribution'))}</h2>
<ul>${distribution}</ul>
${topTags.length ? `<h2>${esc(t('report.topTags'))}</h2>${tagsHtml}` : ''}
${notesHtml}`
}
<p class="footer">${esc(t('report.footer'))}</p>
<script>window.addEventListener('load',function(){setTimeout(function(){window.print()},400)})</script>
</body>
</html>`

  const win = window.open('', '_blank')
  if (!win) return 'blocked'
  win.document.open()
  win.document.write(html)
  win.document.close()
  win.focus()
  return 'ok'
}