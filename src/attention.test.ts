import test from 'node:test'
import assert from 'node:assert/strict'
import {
  checkWords,
  clues,
  keys,
  lesson,
  positions,
  prefix,
  trace,
  vector,
} from '../fixtures/L03.ts'
import { complete, initial, parse, restore, route, updateRecord, visit } from './state.ts'

test('both bank tokens keep their lookup and position signal when the clue changes', () => {
  const [river, savings] = clues.map((clue) => trace(clue, 2, false))
  assert.deepEqual(river.selected, savings.selected)
  assert.equal(river.selected.id, 17)
  assert.deepEqual(river.selected.embedding, [2, 2])
  assert.deepEqual(river.selected.offset, [0, 2])
  assert.deepEqual(river.selected.value, [2, 4])
  assert.deepEqual(river.output, [5, 2])
  assert.deepEqual(savings.output, [1, 6])
})

test('only the prefix contributes and adding a later word cannot change earlier outputs', () => {
  for (const clue of clues) {
    for (const position of positions) {
      const row = trace(clue, position)
      assert.equal(
        row.tokens.reduce((sum, token) => sum + token.weight, 0),
        100,
      )
      for (const [i, token] of row.tokens.entries()) {
        assert.equal(token.masked, i + 1 > position)
        assert.equal(token.weight === 0, token.masked)
      }
      if (position < 3) assert.deepEqual(row.output, trace(clue, position, false).output)
      if (position === 1) assert.deepEqual(row.output, row.selected.value)
    }
  }
  assert.deepEqual(trace('river', 3).output, [4, 3])
  assert.deepEqual(trace('savings', 3).output, [2, 5])
  for (const invalid of [-1, 0, 1.5, 4, NaN]) assert.throws(() => trace('river', invalid))
  assert.throws(() => trace('savings', 3, false))
})

test('only revealed words appear in the word-by-word transcripts', () => {
  for (const [i, variant] of lesson.variants.entries()) {
    const mask = variant.steps[keys.indexOf('mask')]
    const check = variant.steps.at(-1)!
    assert.equal(check.metrics[1].value, i + 1)
    assert.deepEqual(
      check.events.map((event) => event.payload),
      checkWords.slice(0, i + 1),
    )
    assert.ok(check.transcript.includes(prefix(checkWords, i + 1).join(' ')))
    assert.equal(check.transcript.includes('flooded'), i === 2)
    assert.equal(mask.transcript.includes('nearby'), i === 2)
    assert.ok(!mask.transcript.includes('[') && !check.transcript.includes('['))
    assert.equal(mask.events[0].payload.includes('nearby'), i === 2)
  }
  for (const n of [0, 4, 1.5]) assert.throws(() => prefix(checkWords, n))
})

test('links restore each word in Mask and Check without changing the earlier scenes', () => {
  const base = lesson.variants[0]
  assert.equal(base.id, '1')
  assert.deepEqual(keys, [
    'predict',
    'embed',
    'position',
    'match',
    'attend',
    'score',
    'mask',
    'check',
  ])
  assert.deepEqual(lesson.variants.map((v) => Number(v.id)).sort(), positions)
  for (const variant of lesson.variants) {
    for (const [i, step] of variant.steps.entries()) {
      const scene = parse(route('L03', i, variant.id))!
      assert.equal(scene.variant, variant)
      assert.equal(scene.step, step)
      if (step.key === 'check') continue
      if (step.key !== 'mask') {
        assert.deepEqual(step, base.steps[i])
        continue
      }
      const position = Number(variant.id)
      assert.deepEqual(
        step.metrics.map((m) => m.value),
        [3, position, 3 - position],
      )
      for (const [j, clue] of clues.entries()) {
        const { selected, output } = trace(clue, position)
        assert.equal(step.events[j].actor, clue)
        assert.equal(step.events[j].target, selected.word)
        assert.ok(step.events[j].payload.endsWith(vector(output)))
        assert.ok(step.transcript.includes([clue, 'bank', 'nearby'].slice(0, position).join(' ')))
      }
    }
  }
  for (const suffix of ['mask?position=4', 'mask?position=0', 'mask?tokenizer=b', 'brief'])
    assert.equal(parse('#/learn/L03/' + suffix), null)
})

test('old records survive adding L03 and completion still requires an attempt', () => {
  const saved = updateRecord(visit(initial, route('L02', 4, 'b')), 'L02', {
    attempts: 2,
    correct: true,
  })
  const { L01, L02 } = saved.records
  const p = restore(JSON.stringify({ ...saved, records: { L01, L02 } }))
  assert.deepEqual(p, saved)
  const seen = keys.reduce((p, _, i) => visit(p, route('L03', i, '3')), p)
  assert.equal(complete(seen, 'L03'), false)
  const attempted = updateRecord(seen, 'L03', { attempts: 1 })
  assert.equal(complete(attempted, 'L03'), true)
  assert.deepEqual(attempted.records.L02, L02)
  assert.equal(attempted.records.L03.correct, false)
  assert.deepEqual(restore(JSON.stringify(attempted)), attempted)
})
