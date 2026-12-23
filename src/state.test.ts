import test from 'node:test'
import assert from 'node:assert/strict'
import { lesson, keys, labels } from '../fixtures/L01.ts'
import { complete, initial, parse, restore, route, visit, updateRecord } from './state.ts'

test('stable steps and deep links reproduce every variant', () => {
  assert.equal(new Set(keys).size, 6)
  assert.equal(labels.length, keys.length)
  for (const branch of lesson.variants) {
    for (const [i, step] of branch.steps.entries()) {
      assert.equal(parse(route('L01', i, branch.id))?.step, step)
      assert.equal(step.key, keys[i])
      if (step.key === 'check') {
        assert.deepEqual(step.metrics, [{ name: 'Replies shown', value: 1, unit: 'reply' }])
      } else {
        assert.equal(step.metrics[0].value, Math.min(i, 2))
        assert.equal(step.metrics[1].value, 0)
      }
      for (const event of step.events) {
        for (const name of [event.actor, event.target])
          assert.ok(['model', 'profile', 'a', 'b'].includes(name))
      }
    }
  }
  assert.equal(lesson.check.answers.filter((a) => a.correct).length, 1)
  for (const invalid of [
    '#/learn/L01/wrong',
    '#/learn/L01/first?profile=invalid',
    '#/learn/X/predict',
  ])
    assert.equal(parse(invalid), null)
})
test('only the app adds the nickname to the second request', () => {
  const [yes, no] = lesson.variants.map((v) => v.steps)
  assert.deepEqual(yes.slice(0, 3), no.slice(0, 3))
  assert.equal(yes[3].events[0].actor, 'profile')
  assert.equal(yes[3].events[0].target, 'b')
  assert.deepEqual(yes[3].events[1], no[3].events[0])
  assert.deepEqual(no[3].events, no[2].events)
  assert.equal(yes[3].events.at(-1)?.payload, 'It’s Jo.')
  assert.equal(no[3].events.at(-1)?.payload, 'I don’t know.')
  assert.deepEqual(
    yes.slice(0, -1).map((s) => s.metrics[2].value),
    [0, 0, 0, 1, 1],
  )
  assert.ok(no.slice(0, -1).every((s) => s.metrics[2].value === 0))
})
test('visits, attempts and understanding are independent', () => {
  const seen = keys.reduce((state, _, i) => visit(state, route('L01', i, 'off')), initial)
  assert.equal(complete(seen, 'L01'), false)
  assert.equal(complete(updateRecord(seen, 'L01', { attempts: 1 }), 'L01'), true)
  assert.equal(complete(updateRecord(initial, 'L01', { attempts: 1, correct: true }), 'L01'), false)
  assert.deepEqual(visit(seen, seen.last), seen)
  assert.deepEqual(restore(JSON.stringify(seen)), seen)
})
test('invalid saved state is discarded or normalised', () => {
  for (const raw of [null, '', '{', '{"viewed":3}', 'null']) assert.deepEqual(restore(raw), initial)
  assert.deepEqual(
    restore(
      JSON.stringify({
        attempts: 0,
        last: '#trash',
        viewed: ['unknown', 'first', 'first'],
        correct: true,
      }),
    ),
    updateRecord(initial, 'L01', { viewed: ['first'] }),
  )
})
