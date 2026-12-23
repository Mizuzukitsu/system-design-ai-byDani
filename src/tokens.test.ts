import test from 'node:test'
import assert from 'node:assert/strict'
import { decode, encode, examples, input, keys, lesson, range } from '../fixtures/L02.ts'
import { complete, initial, parse, restore, route, updateRecord, visit } from './state.ts'

test('L02 preserves the space in the third token and decodes all three IDs in order', () => {
  assert.equal(input, 'reading reading')
  assert.deepEqual(encode(input, 'a'), [
    { text: 'read', id: 4, start: 0, end: 4 },
    { text: 'ing', id: 7, start: 4, end: 7 },
    { text: ' reading', id: 9, start: 7, end: 15 },
  ])
  assert.equal(range(examples.a.tokens[2]), 'Characters 8–15')
  assert.equal(decode([4, 7, 9], 'a'), input)
  assert.equal(decode([9, 4, 7], 'a'), ' readingreading')
  assert.deepEqual(encode('', 'a'), [])
  assert.equal(decode([], 'a'), '')
  assert.throws(() => encode('reading  reading', 'a'), /character 8/)
  assert.throws(() => decode([12, 9], 'a'), /Unknown teaching ID/)
})
test('only the comparison changes, and both vocabularies reproduce the same input', () => {
  assert.deepEqual(
    examples.b.tokens.map((t) => t.id),
    [12, 9],
  )
  assert.deepEqual(examples.b.tokens[1], examples.a.tokens[2])
  assert.equal(examples.b.decoded, input)
  const [a, b] = lesson.variants
  assert.deepEqual(a.steps.slice(0, 4), b.steps.slice(0, 4))
  assert.deepEqual(a.steps.at(-1), b.steps.at(-1))
  assert.equal(lesson.check.answers.find((answer) => answer.correct)?.label, '4 tokens')
  for (const [j, variant] of lesson.variants.entries()) {
    for (const [i, step] of variant.steps.entries()) {
      const expected = [undefined, 3, 3, 3, j ? 2 : 3, undefined][i]
      const scene = parse(route('L02', i, variant.id))!
      assert.equal(scene.step, step)
      assert.equal(scene.variant, variant)
      assert.deepEqual(
        step.metrics.slice(0, 2).map((m) => m.value),
        step.key === 'check' ? [23, 3] : [15, 2],
      )
      assert.equal(step.metrics[2]?.value, expected)
      for (const event of step.events) {
        for (const endpoint of [event.actor, event.target])
          assert.ok(['input', 'tokens', 'ids', 'tokenizer', 'output'].includes(endpoint))
      }
    }
  }
  for (const suffix of ['split?profile=off', 'ids?tokenizer=c', 'check?tokenizer=b&x=1', 'brief'])
    assert.equal(parse('#/learn/L02/' + suffix), null)
})
test('upgrading L01 progress cannot award a step, attempt or self-score to L02', () => {
  const prior = {
    last: '#/learn/L01/profile?profile=off',
    dark: true,
    attempts: 2,
    selfScore: 3,
    correct: true,
    viewed: ['predict', 'first', 'second', 'profile', 'compare', 'check'],
  }
  const upgraded = restore(JSON.stringify(prior))
  assert.equal(complete(upgraded, 'L01'), true)
  assert.equal(upgraded.dark, true)
  assert.deepEqual(upgraded.records.L02, initial.records.L02)
  const seen = keys.reduce((p, _, i) => visit(p, route('L02', i, 'b')), upgraded)
  assert.equal(complete(seen, 'L02'), false)
  const attempted = updateRecord(seen, 'L02', { attempts: 1, selfScore: 1 })
  assert.equal(complete(attempted, 'L02'), true)
  assert.equal(attempted.records.L02.correct, false)
  assert.deepEqual(attempted.records.L01, upgraded.records.L01)
  assert.equal(attempted.records.L01.last, prior.last)
  assert.deepEqual(restore(JSON.stringify(attempted)), attempted)
  assert.deepEqual(
    restore(JSON.stringify({ records: { L01: prior, L02: { attempts: -1 } } })).records,
    upgraded.records,
  )
})
