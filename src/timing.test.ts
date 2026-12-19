import test from 'node:test'
import assert from 'node:assert/strict'
import {
  actors,
  fullReply,
  shortReply,
  selection,
  batches,
  keys,
  lesson,
  measure,
  original,
  runs,
  windowSeconds,
} from '../fixtures/L06.ts'
import {
  complete,
  initial,
  metricValue,
  parse,
  restore,
  route,
  updateRecord,
  visit,
} from './state.ts'

const [normal, doubled, queued] = lesson.variants

test('time to first visible text includes queue and prefill, then 20 gaps finish the reply', () => {
  const t = measure(original)
  assert.equal(t.queueMs, 200)
  assert.equal(t.prefillMs, 600)
  assert.equal(t.firstMs, 800)
  assert.equal(t.outputTokens, 21)
  assert.equal(t.tokensPerSecond, 20)
  assert.equal(t.intervals, 20)
  assert.equal(t.gapMs, 50)
  assert.equal(t.remainingMs, 1000)
  assert.equal(t.finishMs, 1800)
})

test('the same clock advances from an empty queue result to one visible word, pauses at cache, then gains exactly one gap', () => {
  const stages = normal.steps.slice(1, 5)
  assert.deepEqual(
    stages.map((s) => s.key),
    ['queue', 'prefill', 'cache', 'decode'],
  )
  assert.deepEqual(
    stages.map((s) => s.metrics.map(metricValue)),
    [
      ['0.2 s', '0'],
      ['0.8 s', '1'],
      ['0.8 s', '1'],
      ['0.85 s', '2'],
    ],
  )
  assert.equal(stages[1].events.at(-1)?.payload, 'At')
  assert.equal(stages[2].events[0].target, 'cache')
  assert.deepEqual(
    stages[3].events.map((e) => e.target),
    ['model', 'cache', 'app'],
  )
  assert.equal(stages[3].events.at(-1)?.payload, ' noon')
})

test('each token after “At” maps to one time interval and only Reply changes length', () => {
  const reply = keys.indexOf('reply')
  for (const { id } of runs) {
    const steps = (short: boolean) =>
      lesson.variants.find((v) => v.id === selection(id, short))!.steps
    assert.deepEqual(
      steps(false).filter((s) => s.key !== 'reply'),
      steps(true).filter((s) => s.key !== 'reply'),
    )
    for (const short of [false, true]) {
      const stage = steps(short)[reply]
      const text = short ? shortReply : fullReply
      assert.equal(text.length, short ? 3 : 21)
      assert.equal(text.slice(0, 2).join(''), ' At noon')
      assert.equal(text.at(-1), '.')
      assert.deepEqual(stage.metrics.map(metricValue), ['0.8 s', String(text.length)])
      assert.deepEqual(
        stage.events.map((e) => e.payload),
        text.slice(1),
      )
      assert.equal(
        measure({ ...original, outputTokens: text.length }).remainingMs,
        short ? 100 : 1000,
      )
      assert.equal(parse(route('L06', reply, selection(id, short)))?.step, stage)
    }
  }
})

test('one visible token has zero later intervals and an empty stream has no first token', () => {
  const single = measure({ ...original, queueMs: 0, outputTokens: 1 })
  assert.equal(single.intervals, 0)
  assert.equal(single.finishMs, 600)
  for (const invalid of [
    { outputTokens: 0 },
    { inputTokens: 1.5 },
    { tokensPerSecond: 0 },
    { tokensPerSecond: Infinity },
    { queueMs: -1 },
    { prefillMs: NaN },
  ]) {
    assert.throws(() => measure({ ...original, ...invalid }), RangeError)
  }
})

test('double input and a longer queue yield the same delay for different reasons', () => {
  assert.deepEqual(doubled.timing, { ...original, inputTokens: 800, prefillMs: 1000 })
  assert.deepEqual(queued.timing, { ...original, queueMs: 600 })
  const compare = keys.indexOf('compare')
  for (const variant of [doubled, queued]) {
    const t = measure(variant.timing)
    assert.equal(t.firstMs, 1200)
    assert.equal(t.finishMs, 2200)
    assert.equal(t.remainingMs, measure(original).remainingMs)
    assert.deepEqual(variant.steps[compare].metrics.map(metricValue), [
      String(t.inputTokens),
      '1.2 s',
    ])
    assert.match(variant.steps[compare].transcript, /0\.4 s later/)
    assert.deepEqual(variant.steps.slice(0, compare), normal.steps.slice(0, compare))
    assert.deepEqual(variant.steps.slice(compare + 1), normal.steps.slice(compare + 1))
  }
})

test('higher aggregate throughput can miss the first-token target for the selected chat', () => {
  assert.equal(windowSeconds, 10)
  assert.deepEqual(
    batches.map((b) => [b.replies, b.throughput, b.withinBudget]),
    [
      [20, 2, true],
      [30, 3, false],
    ],
  )
  assert.equal(batches[0].timing.prefillMs, batches[1].timing.prefillMs)
})

test('direct links reproduce every step and the check leaves the calculation hidden', () => {
  for (const { id, steps } of lesson.variants) {
    for (const [i, step] of steps.entries()) {
      assert.equal(parse(route('L06', i, id))?.step, step)
      for (const { actor, target } of step.events)
        assert.ok(actors.includes(actor) && actors.includes(target))
    }
    const check = steps.at(-1)!
    assert.doesNotMatch(JSON.stringify(check), /1\.8 s|20 gaps|1\.2 s/)
    assert.match(check.transcript, /0\.8 s.*21 visible tokens.*20 tokens\/s/)
  }
  assert.deepEqual(
    lesson.check.answers.filter((a) => a.correct).map((a) => a.label),
    ['1.8 s'],
  )
  assert.equal(new Set(lesson.check.answers.map((a) => a.feedback)).size, 3)
  for (const invalid of [
    'compare?run=unknown',
    'compare?input=double',
    'compare?run=double&run=queue',
    'brief',
  ])
    assert.equal(parse('#/learn/L06/' + invalid), null)
})

test('old records survive, experiments and revisits do not count as attempts', () => {
  const previous = updateRecord(initial, 'L05', { attempts: 1, correct: true })
  const { L06, ...records } = previous.records
  let p = restore(JSON.stringify({ ...previous, records }))
  assert.deepEqual(p.records.L06, L06)
  for (const { id } of runs) {
    p = keys.reduce((state, _, i) => visit(state, route('L06', i, id)), p)
  }
  assert.deepEqual(p.records.L06.viewed, keys)
  assert.equal(p.records.L06.attempts, 0)
  assert.equal(complete(p, 'L06'), false)
  const attempted = updateRecord(p, 'L06', { attempts: 1 })
  assert.equal(complete(attempted, 'L06'), true)
  assert.equal(attempted.records.L06.correct, false)
  assert.deepEqual(restore(JSON.stringify(attempted)), attempted)
  assert.deepEqual(attempted.records.L05, previous.records.L05)
})
