import assert from 'node:assert/strict'
import { test } from 'node:test'
import { callGemini } from '../api/_lib/gemini.js'

const summary = 'Days with data: 1 of 7. Daily water goal: 2000 ml.\n2026-12-06: sleep 8h, water 1500ml, mood 4/5'
const question = { role: 'user', text: 'How much water did I log?' }
const report = { headline: 'One logged day', highlights: ['1500 ml of water'], tip: 'Keep logging.' }
const notes = { summary: 'Walking came up.', sentiment: 'positive', themes: [{ name: 'Walking', count: 1, tone: 'positive' }] }
const capture = { mood: null, sleep: null, waterMl: 500, exercise: [], meals: [] }
const tool = { action: 'tool', name: 'get_overview', args: { days: 7 } }
const answer = { action: 'answer', text: '1500 ml.' }
const cases = [
  ['capture', { text: 'I drank 500 ml of water.' }, capture, capture],
  ['insights', { summary }, 'Logged 1500 ml.', { text: 'Logged 1500 ml.' }],
  ['chat', { summary, messages: [question] }, '1500 ml.', { text: '1500 ml.' }],
  ['coach', { steps: [question] }, tool, tool],
  ['coach', { steps: [question, { role: 'tool_call', name: 'get_overview', args: tool.args }, { role: 'tool_result', name: 'get_overview', result: { summary } }] }, answer, answer],
  ['report', { summary }, report, report],
  ['notes', { notes: [{ date: '12/6/2026', mood: 4, text: 'Enjoyed my walk.' }] }, notes, notes],
  ['prompt', { mood: 4, tags: ['outdoors'] }, 'What felt good today?', { text: 'What felt good today?' }],
]

function candidate(value) {
  return Response.json({ candidates: [{ finishReason: 'STOP', content: { parts: [
    { thought: true, text: 'internal' },
    { text: typeof value === 'string' ? value : JSON.stringify(value) },
  ] } }] })
}
let uid = 0
function setup(t, replies) {
  t.mock.method(globalThis, 'fetch', async (url, options) => {
    assert.ok(options.signal)
    if (url.includes('accounts:lookup')) return Response.json({ users: [{ localId: String(++uid) }] })
    assert.ok(replies.length, 'unexpected generation attempt')
    return replies.shift()
  })
}
async function invoke(name, body) {
  const { default: handle } = await import(`../api/${name}.js`)
  const reply = { status(code) { this.code = code; return this }, json(data) { this.data = data } }
  await handle({ method: 'POST', headers: {}, body: { idToken: 'test-token', language: 'en', ...body } }, reply)
  return reply
}
process.env.FIREBASE_API_KEY = 'test'
process.env.GEMINI_API_KEY = 'test'
for (const [name, body, value, expected] of cases) {
  test(`${name} returns its UI contract`, async t => {
    setup(t, [candidate(value)])
    const reply = await invoke(name, body)
    assert.equal(reply.code, 200)
    assert.deepEqual(reply.data, expected)
  })
}
test('temporarily unavailable model recovers on the second attempt', async t => {
  setup(t, [new Response(null, { status: 503 }), candidate('Recovered')])
  assert.deepEqual((await invoke('insights', { summary })).data, { text: 'Recovered' })
})
test('invalid report shape is retried before returning to the UI', async t => {
  setup(t, [candidate({ headline: 'incomplete' }), candidate(report)])
  assert.deepEqual((await invoke('report', { summary })).data, report)
})
test('safety stop ends generation', async t => {
  const replies = [Response.json({ promptFeedback: { blockReason: 'SAFETY' } }), candidate('unexpected')]
  setup(t, replies)
  assert.equal(await callGemini({ system: 'test', contents: [] }), null)
  assert.equal(replies.length, 1)
})
test('sustained provider failure ends after two calls', async t => {
  const replies = Array.from({ length: 2 }, () => new Response(null, { status: 503 }))
  setup(t, replies)
  assert.equal((await invoke('insights', { summary })).code, 502)
  assert.equal(replies.length, 0)
})
test('missing session never sends user content', async t => {
  const fetch = t.mock.method(globalThis, 'fetch', () => { throw Error('Unexpected call') })
  assert.equal((await invoke('capture', { text: 'Water 500 ml', idToken: null })).code, 401)
  assert.equal(fetch.mock.callCount(), 0)
})
test('Firebase outage has a different status from expired sign-in', async t => {
  t.mock.method(globalThis, 'fetch', () => Promise.resolve(new Response(null, { status: 503 })))
  assert.equal((await invoke('insights', { summary })).code, 503)
})
test('only an availability failure enables the device fallback', async t => {
  const replies = [new Response(null, {status:503}), new Response(null, {status:503}),
    Response.json({promptFeedback:{blockReason:'SAFETY'}})]
  setup(t, replies)
  const headers = new Map()
  const res = {setHeader(key,value) { headers.set(key,value) }}
  await callGemini({system:'test',contents:[]},res)
  assert.equal(headers.get('X-AI-Availability'),'temporary')
  headers.clear()
  await callGemini({system:'test',contents:[]},res)
  assert.equal(headers.size,0)
})
