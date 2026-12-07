import assert from 'node:assert/strict'
import { test } from 'node:test'
import { deviceAnswer } from '../src/utils/deviceAnswers.js'
const summary = 'Daily water goal: 2000 ml.\n2026-12-05: mood 4/5, water 1000ml\n2026-12-06: water 1900ml, sleep 8h'
function run(route, data) {
  const result = deviceAnswer('/api/'+route, { summary, ...data })
  assert.equal(result.source, 'device')
  return result
}
test('Capture only drafts explicit positive inputs', () => {
  const r = run('capture', {text:'I drank 500 ml of water and walked for 20 minutes.'})
  assert.equal(r.waterMl,500)
  assert.equal(r.exercise[0].duration,20)
  for (const text of ['I did not drink 500 ml of water.', 'I drank 500 ml of coffee.', 'I drank 500 ml yesterday.']) assert.equal(run('capture',{text}).waterMl,null)
})
test('Insights use logged days and report observes the given window', () => {
  assert.match(run('insights').text,/1450 ml.*2 logged/)
  assert.match(run('insights').text,/8 h.*1 logged/)
  const r=run('report');assert.match(r.headline,/2 logged/);assert.ok(r.highlights.length)
})
test('Chat answers dates and reports unsupported questions honestly', () => {
  const ask=text=>run('chat',{messages:[{role:'user',text}]}).text
  assert.match(ask('How much water did I log on December 6?'),/1900 ml/)
  assert.match(ask('Water on 2026-12-05'),/1000 ml/)
  assert.match(ask('water on 2020-01-01'),/No matching/)
  assert.match(ask('How much water did my friend drink?'),/Try/)
})
test('Coach uses the device forecast and never proposes changes', () => {
  const steps=[{role:'user',text:'forecast'}]
  assert.equal(run('coach',{steps}).name,'get_forecast')
  steps.push({role:'tool_result',name:'get_forecast',result:{tomorrow_mood:4.2}})
  assert.match(run('coach',{steps}).text,/4.2\/5/)
  assert.equal(run('coach',{steps:[{role:'user',text:'Log water now'}]}).name,'get_overview')
})
test('Note keywords count distinct notes, without claiming sentiment', () => {
  const r=run('notes',{notes:[{text:'Walking walking outdoors.'},{text:'Walking quickly.'}]})
  assert.equal(r.themes[0].name,'walking');assert.equal(r.themes[0].count,2);assert.equal(r.sentiment,null)
})
test('Journal Prompt available locally', () => assert.match(run('prompt',{language:'gu'}).text,/ક્ષણ/))
