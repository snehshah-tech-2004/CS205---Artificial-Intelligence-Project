import { useEffect, useRef, useState } from 'react'
import { callApi } from '../utils/api'
import { useLocalOnly } from '../utils/privacy'

const summary = 'Days with data: 1 of 7. Daily water goal: 2000 ml.\n2026-12-06: water 1500ml, sleep 8h, mood 4/5.'
const question = 'How many ml of water were logged?'
const mentionsWater = text => /1[,.\s]?500|1[.,]5\s*(?:l|lit)/i.test(text || '')
const hasText = value => typeof value === 'string' && Boolean(value.trim())

async function checkCoach(send) {
  const steps = [{ role: 'user', text: question }]
  for (let i = 0; i < 3; i += 1) {
    const reply = await send('coach', { steps })
    if (reply.action === 'answer') return steps.length > 1 && mentionsWater(reply.text)
    if (reply.action !== 'tool' || reply.name !== 'get_overview') return false
    steps.push({ role: 'tool_call', name: reply.name, args: reply.args },
      { role: 'tool_result', name: reply.name, result: { summary } })
  }
  return false
}

const checks = [
  ['Capture', async send => (await send('capture', { text: 'I drank 500 ml of water.' })).waterMl === 500],
  ['AI Insights', async send => hasText((await send('insights', { summary })).text)],
  ['Ask Your Data', async send => mentionsWater((await send('chat', { summary, messages: [{ role: 'user', text: question }] })).text)],
  ['AI Coach', checkCoach],
  ['Weekly Report', async send => {
    const report = await send('report', { summary })
    return hasText(report.headline) && hasText(report.tip) && report.highlights?.some(hasText)
  }],
  ['Note Themes', async send => {
    const result = await send('notes', { notes: [{ date: '12/6/2026', mood: 4, text: 'I enjoyed my walk outdoors.' }] })
    return hasText(result.summary) && result.themes?.some(theme => hasText(theme.name))
  }],
  ['Journal Prompt', async send => hasText((await send('prompt', { mood: 4, tags: ['outdoors'] })).text)],
]

export default function AiChecks() {
  const [rows, setRows] = useState([])
  const [running, setRunning] = useState(false)
  const ref = useRef(null)
  const local = useLocalOnly()
  useEffect(() => () => ref.current?.abort(), [])
  useEffect(() => { if (local) ref.current?.abort() }, [local])
  async function run() {
    if (ref.current || local) return
    const controller = new AbortController()
    ref.current = controller
    setRows([])
    setRunning(true)
    const send = (route, data) => callApi('/api/' + route, { ...data, language: 'en' }, controller.signal)
    try {
      for (const [name, check] of checks) {
        if (controller.signal.aborted) break
        const start = performance.now()
        let status
        try {
          status = await check(send) ? 'Passed' : 'Unexpected answer'
        } catch (err) {
          status = err.kind || 'Request failed'
        }
        if (controller.signal.aborted) break
        const seconds = ((performance.now() - start) / 1000).toFixed(1)
        setRows(list => [...list, { name, status, seconds }])
      }
    } finally {
      ref.current = null
      setRunning(false)
    }
  }
  return (
    <section className="card">
      <h2 className="text-lg font-bold">Live AI checks</h2>
      <p className="my-2 text-sm">Send seven synthetic examples through your signed-in session. Each check displays its result and elapsed time. Your entries stay untouched.</p>
      <button className="btn-primary" disabled={running || local} onClick={run}>{running ? 'Checking…' : 'Run live AI checks'}</button>
      {local && <p>Local-only mode is enabled.</p>}
      <ul className="mt-3 space-y-1" aria-live="polite">{rows.map(row => <li key={row.name}>{row.name} · {row.status} · {row.seconds} s</li>)}</ul>
    </section>
  )
}
