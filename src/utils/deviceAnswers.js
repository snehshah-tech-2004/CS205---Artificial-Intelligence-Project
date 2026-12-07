// Restricted, deterministic operations. Each answer uses only this request's data.
const label = 'On-device'
const metrics = [
  { key: 'water', unit: 'ml', match: /\b(water|hydration)\b/i },
  { key: 'sleep', unit: 'h', match: /\bsleep\b/i },
  { key: 'mood', unit: '/5', match: /\bmood\b/i },
  { key: 'exercise', unit: 'min', match: /\b(exercise|workout)\b/i },
  { key: 'food', unit: 'kcal', match: /\b(food|calories)\b/i },
]

function daysOf(summary = '') {
  return summary.split('\n').flatMap(line => {
    const row = /^(\d{4}-\d{2}-\d{2}): (.*)$/.exec(line)
    if (!row) return []
    const values = {}
    for (const [, key, n] of row[2].matchAll(/\b(water|sleep|mood|exercise|food) (\d+(?:\.\d+)?)/g)) values[key] = Number(n)
    return [{ date: row[1], values }]
  })
}

function stats(rows) {
  return metrics.flatMap(({ key, unit }) => {
    const days = rows.filter(row => row.values[key] !== undefined)
    if (!days.length) return []
    const mean = days.reduce((sum, row) => sum + row.values[key], 0) / days.length
    return [`${key}: ${Number(mean.toFixed(1))} ${unit} on average across ${days.length} logged day(s).`]
  })
}

function answer(summary, question) {
  const rows = daysOf(summary)
  const help = 'Try “latest water”, “average sleep”, or “water on YYYY-MM-DD”.'
  // Match a defined query grammar. Never silently discard a date, condition or comparison.
  let q = question.trim().toLowerCase().replace(/[?.!]$/, '')
  if (/^how (many ml of water were logged|much water did i log)$/.test(q) && rows.length === 1) q = 'latest water'
  const namedDate = /^(?:how much )?(water|sleep|exercise|food|calories|mood)(?: did i log)? on ([a-z]+) (\d{1,2})(?:,? (\d{4}))?$/.exec(q)
  if (namedDate) {
    const [, word, month, day, year] = namedDate
    const months = 'january february march april may june july august september october november december'.split(' ')
    const m = months.indexOf(month) + 1
    const suffix = '-' + String(m).padStart(2, '0') + '-' + day.padStart(2, '0')
    const matches = rows.filter(row => row.date.endsWith(suffix) && (!year || row.date.startsWith(year + '-')))
    if (matches.length === 0) return 'No matching entries.'
    if (matches.length > 1) return help
    q = word + ' on ' + matches[0].date
  }
  const parsed = /^(latest|average) (water|sleep|mood|exercise|food|calories)$/.exec(q)
  const dated = /^(?:how much )?(water|sleep|mood|exercise|food|calories)(?: did i log)? on (\d{4}-\d{2}-\d{2})$/.exec(q)
  if (!parsed && !dated) return help
  const word = parsed ? parsed[2] : dated[1]
  const metric = metrics.find(m => m.match.test(word))
  const available = rows.filter(row => row.values[metric.key] !== undefined)
  if (parsed?.[1] === 'average') {
    return stats(available.map(row => ({ ...row, values: { [metric.key]: row.values[metric.key] } })))[0] || 'No matching entries.'
  }
  const row = dated ? available.find(r => r.date === dated[2]) : available.at(-1)
  return row ? `${row.date} · ${word}: ${row.values[metric.key]} ${metric.unit}.` : 'No matching entries.'
}

function capture(text) {
  const out = { waterMl: null, sleep: null, mood: null, exercise: [], meals: [] }
  // Only accept complete affirmative clauses. Unknown clauses remain for manual review.
  for (const clause of text.toLowerCase().replace(/[.!]$/, '').split(/\s+and\s+|[,;]/)) {
    const part = clause.trim().replace(/^i /, '')
    let m
    if ((m = /^(?:drank |logged )(\d{1,4})\s*ml (?:of )?water$/.exec(part) || /^water (\d{1,4})\s*ml$/.exec(part))) {
      const amount = (out.waterMl || 0) + Number(m[1])
      if (Number(m[1]) >= 50 && amount <= 5000) out.waterMl = amount
    } else if ((m = /^(?:slept(?: for)? |sleep )(\d+(?:\.\d+)?)\s*(?:h|hours?)$/.exec(part)) && +m[1] >= 1 && +m[1] <= 16) {
      out.sleep = { hours: +m[1] }
    } else if ((m = /^(walked|ran|cycled)(?: for)? (\d+)\s*(?:min|minutes?)$/.exec(part)) && +m[2] >= 1 && +m[2] <= 600) {
      out.exercise.push({ type: { walked: 'Walking', ran: 'Running', cycled: 'Cycling' }[m[1]], duration: +m[2] })
    } else if ((m = /^mood ([1-5])(?:\/5)?$/.exec(part))) {
      out.mood = { value: +m[1], tags: [], note: '' }
    }
  }
  return out
}

function coach(steps) {
  const i = steps.findLastIndex(step => step.role === 'user')
  const question = steps[i]?.text || ''
  const turn = steps.slice(i + 1)
  const forecasting = /^(forecast|forecast tomorrow|plan tomorrow to give my mood the best chance)[?.!]?$/i.test(question.trim())
  const name = forecasting ? 'get_forecast' : 'get_overview'
  const result = turn.find(step => step.role === 'tool_result' && step.name === name)?.result
  if (!result) return { action: 'tool', name, args: forecasting ? {} : { days: 30 } }
  const reply = forecasting
    ? (Number.isFinite(result.tomorrow_mood) ? `Tomorrow’s model estimate: ${result.tomorrow_mood}/5.` : 'More logged days are needed for a forecast.')
    : answer(result.summary, question)
  return { action: 'answer', text: `${label} · ${reply}` }
}

export function deviceAnswer(path, body) {
  const rows = daysOf(body.summary)
  const highlights = stats(rows)
  let value
  switch (path) {
    case '/api/insights':
      value = { text: [label + ' · Logged averages', ...highlights.map(s => '- ' + s)].join('\n') }
      break
    case '/api/report':
      value = { headline: `${label} · ${rows.length} logged day(s) in this report`, highlights: highlights.slice(0, 3), tip: 'Review missing days before comparing weeks.' }
      break
    case '/api/chat':
      value = { text: `${label} · ${answer(body.summary, body.messages.at(-1).text)}` }
      break
    case '/api/coach':
      value = coach(body.steps)
      break
    case '/api/capture':
      value = capture(body.text)
      break
    case '/api/notes': {
      const counts = new Map()
      const stop = new Set('about after again been felt from have just more really some that them then there they this today very were with would'.split(' '))
      for (const note of body.notes) {
        const words = note.text.toLocaleLowerCase().match(/[\p{L}][\p{L}\p{M}]{3,}/gu) || []
        for (const word of new Set(words)) if (!stop.has(word)) counts.set(word, 1 + (counts.get(word) || 0))
      }
      const themes = [...counts].sort((a,b) => b[1]-a[1] || a[0].localeCompare(b[0])).slice(0,5)
        .map(([name,count]) => ({ name, count, tone: 'neutral' }))
      value = { summary: `${label} · Word counts across ${body.notes.length} note(s). Each word counts once per note.`, themes, sentiment: null }
      break
    }
    case '/api/prompt':
      value = { text: ({ gu: 'આજના દિવસની કઈ ક્ષણ યાદ રાખવા માંગો છો?', hi: 'आज का कौन सा पल आप याद रखना चाहेंगे?' })[body.language] || 'Which moment from today would you like to remember?' }
      break
    default: throw new Error('Unsupported device operation')
  }
  return { ...value, source: 'device' }
}
