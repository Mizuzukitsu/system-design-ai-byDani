import test from 'node:test'
import assert from 'node:assert/strict'
import { calculations, distribution, keys, lesson, runId, temperatures } from '../fixtures/L04.ts'
import { complete, initial, parse, restore, route, updateRecord, visit } from './state.ts'

test('the three logits give 60%, 30%, 10% and different winners at temperature 1', () => {
  const d = distribution(1)
  assert.deepEqual(
    d.tokens.map((t) => t.logit),
    [Math.log(6), Math.log(3), 0],
  )
  assert.deepEqual(
    d.tokens.map((t) => t.probability),
    [0.6, 0.3, 0.1],
  )
  assert.deepEqual(
    d.tokens.map((t) => [t.start, t.end]),
    [
      [0, 0.6],
      [0.6, 0.9],
      [0.9, 1],
    ],
  )
  assert.equal(d.draw, 0.72)
  assert.equal(d.sample.word, 'café')
  assert.equal(d.greedy.word, 'park')
  assert.deepEqual(
    lesson.check.answers.filter((a) => a.correct).map((a) => a.label),
    ['Sample café, greedy park'],
  )
})

test('the draw uses half-open ranges, including exact boundaries and unrounded values', () => {
  for (const [point, expected] of [
    [0, 'park'],
    [0.6 - Number.EPSILON, 'park'],
    [0.6, 'café'],
    [0.9 - Number.EPSILON, 'café'],
    [0.9, 'pier'],
    [1 - Number.EPSILON, 'pier'],
  ] as const) {
    assert.equal(distribution(1, point).sample.word, expected)
  }
  assert.equal(distribution(0.5, 0.7829).sample.word, 'café')
  for (const point of [-1, 1, NaN, Infinity]) assert.throws(() => distribution(1, point))
  for (const t of [-1, 0, NaN, Infinity]) assert.throws(() => distribution(t))
})

test('temperature rescales logits before softmax, keeping the draw and ranking fixed', () => {
  for (const t of temperatures) {
    const d = distribution(t)
    const exp = [6, 3, 1].map((n) => Math.exp(Math.log(n) / t))
    const total = exp.reduce((sum, n) => sum + n)
    for (const [i, token] of d.tokens.entries()) {
      assert.ok(Math.abs(token.probability - exp[i] / total) < 1e-14)
      assert.equal(token.start, i ? d.tokens[i - 1].end : 0)
    }
    assert.equal(d.tokens[2].end, 1)
    assert.equal(d.draw, 0.72)
    assert.equal(d.greedy.id, 'park')
    assert.equal(d.sample.id, t === 0.5 ? 'park' : 'cafe')
  }
})

test('a saved run restores each setting only on its own step and keeps the check independent', () => {
  assert.deepEqual(keys, ['predict', 'scores', 'softmax', 'decode', 'temperature', 'check'])
  const base = lesson.variants[0]
  assert.equal(base.id, 'sample')
  assert.equal(lesson.variants.length, 6)
  for (const variant of lesson.variants) {
    const { policy, temperature, draw } = variant.settings
    assert.equal(variant.id, runId(policy, temperature))
    assert.equal(draw, 0.72)
    for (const [i, step] of variant.steps.entries()) {
      const scene = parse(route('L04', i, variant.id))!
      assert.equal(scene.variant, variant)
      assert.equal(scene.step, step)
      if (step.key === 'decode') {
        assert.equal(step.events[0].target, policy === 'sample' ? 'cafe' : 'park')
        assert.deepEqual(
          step.metrics.map((m) => m.value),
          [0.72, 3],
        )
      } else if (step.key === 'temperature') {
        assert.deepEqual(
          step.metrics.map((m) => m.value),
          [temperature, 0.72, 3],
        )
        assert.deepEqual(
          step.events.map((e) => e.target),
          [temperature === 0.5 ? 'park' : 'cafe', 'park'],
        )
      } else assert.deepEqual(step, base.steps[i])
    }
    assert.doesNotMatch(variant.steps[5].transcript, /picks|0\.90|second range/)
  }
  for (const tail of [
    'temperature?run=zero',
    'decode?mode=sample',
    'decode?run=greedy_low&draw=1',
    'brief',
  ])
    assert.equal(parse('#/learn/L04/' + tail), null)
})

test('the guide introduces each concept before the calculation or the dial', () => {
  for (const { steps } of lesson.variants) {
    const [, scores, softmax, decode, tune] = steps
    assert.match(scores.transcript, /Softmax/)
    assert.match(softmax.transcript, /10 equally likely tickets/)
    assert.match(decode.transcript, /Temperature controls/)
    assert.equal(tune.metrics[0].name, 'Temperature')
    for (const step of steps.slice(0, 4)) {
      assert.equal(
        step.metrics.some((m) => m.name === 'Temperature'),
        false,
      )
      assert.doesNotMatch(step.explanation + step.transcript, /ln\(|exp\(/)
    }
  }
  assert.match(calculations.softmax.join(' '), /exp\(ln\(6\)\) = 6/)
  assert.match(calculations.temperature.join(' '), /Divide each score/)
})

test('older progress survives L04 and replaying a route cannot count as a check', () => {
  const previous = visit(initial, route('L03', 4, '3'))
  const { L01, L02, L03 } = previous.records
  const restored = restore(JSON.stringify({ ...previous, records: { L01, L02, L03 } }))
  assert.deepEqual(restored, previous)
  const seen = keys.reduce((p, _, i) => visit(p, route('L04', i, 'greedy_low')), restored)
  assert.equal(complete(seen, 'L04'), false)
  assert.deepEqual(visit(seen, seen.last), seen)
  const attempted = updateRecord(seen, 'L04', { attempts: 1 })
  assert.equal(complete(attempted, 'L04'), true)
  assert.equal(attempted.records.L04.correct, false)
  assert.deepEqual(restore(JSON.stringify(attempted)), attempted)
  assert.deepEqual(attempted.records.L03, L03)
})
