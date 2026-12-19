import test from 'node:test'
import assert from 'node:assert/strict'
import { actors, endings, keys, lesson, variantId } from '../fixtures/L05.ts'
import { runs, scenarios, type Recovery } from '../fixtures/disconnect.ts'
import { complete, initial, parse, restore, route, updateRecord, visit } from './state.ts'

const [normal, limited, interrupted] = lesson.variants.map((v) => v.steps)

test('each next prediction uses the prompt and all previous choices, including spaces', () => {
  const predictions = normal.filter((step) => step.events.some((e) => e.target === 'prefix'))
  assert.deepEqual(
    predictions.map((step) => step.events[0].payload),
    ['What time?', 'What time? At', 'What time? At noon'],
  )
  assert.deepEqual(
    predictions.map((step) => step.events[1].payload),
    [' At', ' noon', '.'],
  )
  assert.deepEqual(normal[0].frame.tokens, [])
  assert.deepEqual(normal[1].frame.messages, [])
  assert.deepEqual(normal[2].frame.tokens, [' At', ' noon'])
  assert.deepEqual(normal[2].frame.messages, [])
  assert.deepEqual(normal[3].frame.tokens, normal[2].frame.tokens)
  assert.deepEqual(normal[3].frame.messages, [' At noon'])
  assert.deepEqual(normal[4].frame.messages, [' At noon', '.'])
  assert.equal(normal[4].frame.outcome, 'pending')
})

test('END and a dropped stream have identical visible text but different evidence', () => {
  assert.deepEqual(normal.slice(0, 5), interrupted.slice(0, 5))
  assert.equal(normal[5].frame.outcome, 'complete')
  assert.deepEqual(
    normal[5].events.map((e) => e.payload),
    ['END', 'Complete'],
  )
  assert.equal(interrupted[5].frame.outcome, 'unknown')
  assert.equal(
    interrupted[5].events.some((e) => e.target === 'app'),
    false,
  )
  for (const step of [normal[5], interrupted[5]]) {
    assert.equal(step.frame.messages.join(''), ' At noon.')
    assert.deepEqual(
      step.metrics.map((m) => m.value),
      [3, 2],
    )
  }
})

test('a budget of two stops before punctuation, including on the previous step', () => {
  assert.deepEqual(normal.slice(0, 4), limited.slice(0, 4))
  for (const step of limited.slice(4, 6)) {
    assert.deepEqual(step.frame.tokens, [' At', ' noon'])
    assert.deepEqual(step.frame.messages, [' At noon'])
    assert.deepEqual(
      step.metrics.map((m) => m.value),
      [2, 1],
    )
    assert.equal(
      step.events.some((e) => e.actor === 'model'),
      false,
    )
  }
  assert.equal(limited[5].frame.outcome, 'limit')
  assert.equal(limited[5].events[0].payload, 'Limit reached')
})

function recover(recovery: Recovery, ending = 'drop') {
  const hash = route('L05', keys.indexOf('recover'), variantId(ending, recovery))
  const step = parse(hash)!.step
  assert.ok('frame' in step && step.frame.recovery === recovery)
  return step
}

test('all three server outcomes leave the app with identical evidence until lookup', () => {
  for (const { id } of scenarios) {
    const step = recover(id)
    assert.deepEqual(step.frame.messages, interrupted[5].frame.messages)
    assert.equal(step.frame.outcome, 'unknown')
    assert.equal(runs[id].reply, 'At noon.')
    assert.equal(
      step.events.some((e) => e.target === 'app'),
      false,
    )
    assert.deepEqual(
      step.metrics.map((m) => m.value),
      [0, 0],
    )
    assert.match(step.transcript, /No final status/)
    const checked = recover(runs[id].next)
    assert.equal(checked.events.at(-2)?.payload, 'R7')
    assert.equal(checked.events.at(-1)?.target, 'app')
    assert.deepEqual(
      checked.metrics.map((m) => m.value),
      [1, 0],
    )
  }
  assert.equal(recover(runs.finished.next).frame.outcome, 'complete')
  assert.equal(runs.saved.reply, runs.finished.reply)
  assert.match(runs.saved.takeaway, /interrupted/)
})

test('a later lookup recovers the full original reply while a retry starts a new request', () => {
  const waiting = recover(runs.running.next)
  assert.equal(waiting.frame.outcome, 'pending')
  assert.equal(runs.waiting.reply, 'At noon.')
  const saved = recover(runs.waiting.next)
  assert.equal(saved.frame.outcome, 'complete')
  assert.deepEqual(
    saved.events.slice(2).map((e) => e.payload),
    ['R7', 'In progress', 'R7', 'Complete · At noon. Bring ID.'],
  )
  assert.deepEqual(
    saved.metrics.map((m) => m.value),
    [2, 0],
  )
  assert.equal(runs.longer.reply, 'At noon. Bring ID.')
  const stopped = recover(runs.cancelled.next)
  assert.equal(stopped.frame.outcome, 'cancelled')
  assert.equal(runs.stopped.reply, 'At noon.')
  assert.equal(stopped.events.at(-1)?.payload, 'Cancelled')
  const retry = recover(runs.stopped.next)
  assert.deepEqual(retry.events.slice(0, -2), stopped.events)
  assert.deepEqual(
    retry.events.slice(-2).map((e) => e.payload),
    ['R8 · What time?', 'R8 · At 12:00.'],
  )
  assert.deepEqual(
    retry.metrics.map((m) => m.value),
    [1, 1],
  )
})

test('recovery controls preserve the selected ending and never record an assessment', () => {
  for (const { id } of endings) {
    for (const recovery of Object.keys(runs) as Recovery[]) {
      const variant = variantId(id, recovery)
      const hash = route('L05', keys.indexOf('recover'), variant)
      const p = restore(JSON.stringify(visit(initial, hash)))
      assert.equal(p.last, hash)
      assert.deepEqual(p.records.L05.viewed, ['recover'])
      assert.equal(p.records.L05.attempts, 0)
      assert.deepEqual(parse(route('L05', 5, variant))!.step, parse(route('L05', 5, id))!.step)
      assert.equal(recover(recovery, id).frame.recovery, recovery)
    }
  }
})

test('routes recreate the selected trace, and the fresh check conceals prior outcomes', () => {
  for (const variant of lesson.variants) {
    for (const [i, step] of variant.steps.entries()) {
      const current = parse(route('L05', i, variant.id))!
      assert.equal(current.step, step)
      for (const { actor, target } of step.events)
        assert.ok(actors.includes(actor) && actors.includes(target))
      if (step.frame.messages.length)
        assert.equal(step.frame.messages.join(''), step.frame.tokens.join(''))
    }
    const check = variant.steps.at(-1)!
    assert.equal(check, normal.at(-1))
    assert.deepEqual(
      check.metrics.map((m) => m.name),
      ['Messages'],
    )
    assert.deepEqual(check.frame, normal[0].frame)
    assert.doesNotMatch(check.transcript, /noon|tokenizer|usage|group|split/i)
  }
  for (const suffix of [
    'finish?ending=invalid',
    'third?ending=limit&ending=drop',
    'stream?run=drop',
    'brief',
  ])
    assert.equal(parse('#/learn/L05/' + suffix), null)
})

test('existing progress survives adding L05 and viewing the comparison cannot pass the check', () => {
  const before = updateRecord(initial, 'L04', { attempts: 2, correct: true })
  const { L05, ...records } = before.records
  const p = restore(JSON.stringify({ ...before, records }))
  assert.deepEqual(p.records.L05, L05)
  const viewed = keys.reduce((state, _, i) => visit(state, route('L05', i, 'drop')), p)
  assert.equal(complete(viewed, 'L05'), false)
  const attempted = updateRecord(viewed, 'L05', { attempts: 1 })
  assert.equal(complete(attempted, 'L05'), true)
  assert.equal(attempted.records.L05.correct, false)
  assert.deepEqual(restore(JSON.stringify(attempted)), attempted)
  assert.deepEqual(attempted.records.L04, before.records.L04)
})
