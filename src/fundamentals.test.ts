import test from 'node:test'
import assert from 'node:assert/strict'
import { lessons, type LessonId } from './lessons.ts'
import { initial, respond, restore, visit } from './state.ts'
import { fresh, exercises } from '../fixtures/recall.ts'
import { encode, checkInput } from '../fixtures/L02.ts'
import { matches, outputs, trace, explainMask } from '../fixtures/L03.ts'
import { checkDraw, distribution } from '../fixtures/L04.ts'
import { challenge } from '../fixtures/L06.ts'
import { candidates, evaluate, extraQueueMs } from '../fixtures/L07.ts'

const ids = Object.keys(lessons) as LessonId[]
test('every step has a reading and each lesson has two different problems with feedback', () => {
  assert.deepEqual(ids, ['L01', 'L02', 'L03', 'L04', 'L05', 'L06', 'L07', 'C01'])
  for (const id of ids) {
    const { keys, readings, lesson } = lessons[id]
    assert.deepEqual(Object.keys(readings).sort(), [...keys].sort())
    for (const reading of Object.values(readings)) {
      assert.match(reading.title, /\?$/)
      assert.ok(reading.paragraphs.length > 0)
    }
    assert.notEqual(fresh[id].question, lesson.check.question)
    for (const problem of [fresh[id], lesson.check]) {
      assert.equal(problem.answers.filter((a) => a.correct).length, 1)
      assert.ok(problem.answers.every((a) => a.feedback.trim()))
    }
  }
  assert.equal(exercises.length, 2)
  for (const exercise of exercises) assert.equal(exercise.criteria.length, 3)
})

test('changing the clue changes the scores even with equal match scores and shares', () => {
  assert.deepEqual(matches, [1, 1])
  for (const { clue, output, scores } of outputs) {
    const row = trace(clue, 2, false)
    assert.deepEqual(
      row.tokens.map((t) => t.weight),
      [50, 50],
    )
    assert.deepEqual(output, row.output)
    assert.deepEqual(
      scores.map((s) => s.score),
      output,
    )
    const leader = scores.reduce((a, b) => (a.score > b.score ? a : b))
    assert.equal(leader.word, clue === 'river' ? 'eroded' : 'closed')
  }
  assert.doesNotMatch(explainMask(2), /nearby/)
  assert.match(explainMask(3), /\[4, 3\].*\[2, 5\]/)
})

test('new checks agree with the tokenizer, interval endpoints, token gaps and delayed p95', () => {
  assert.deepEqual(
    encode(checkInput, 'a').map((t) => t.id),
    [4, 7, 9, 9],
  )
  assert.equal(checkDraw, 0.6)
  const { sample, greedy } = distribution(1, checkDraw)
  assert.deepEqual([sample.word, greedy.word], ['café', 'park'])
  assert.deepEqual(
    [challenge.outputTokens, challenge.intervals, challenge.finishMs],
    [11, 10, 1300],
  )
  const delayed = candidates.map((c) => evaluate({ ...c, p95Ms: c.p95Ms + extraQueueMs }, 95))
  assert.deepEqual(
    delayed.map((c) => [c.eligible, c.margin, c.spareMs]),
    [
      [false, -7, 500],
      [false, 1, -100],
    ],
  )
})

test('reveals carry across routes and reload. Only the unseen follow-up can earn independent credit', () => {
  for (const id of ids) {
    const revealed = respond(initial, id, 'check', 'reveal')
    assert.equal(revealed.records[id].attempts, 0)
    const saved = restore(JSON.stringify(visit(revealed, '#/learn/' + id + '/predict')))
    const helped = respond(saved, id, 'check', 'right')
    const record = helped.records[id]
    assert.deepEqual([record.attempts, record.assisted, record.correct], [1, 1, false])
    const second = respond(helped, id, 'fresh', 'right')
    assert.equal(second.records[id].correct, true)
    assert.deepEqual(restore(JSON.stringify(second)), second)
    assert.equal(respond(second, id, 'fresh', 'wrong').records[id].correct, true)
  }
})
test('wrong answers expose feedback only on that problem. Self-scores cannot grant credit', () => {
  const first = respond(initial, 'L03', 'fresh', 'wrong')
  const again = respond(first, 'L03', 'fresh', 'right')
  assert.equal(again.records.L03.correct, false)
  const stored = restore(JSON.stringify({ ...again, recall: { support: 3, buffering: 0 } }))
  assert.deepEqual(stored.recall, { support: 3, buffering: 0 })
  assert.equal(stored.records.L03.correct, false)
  assert.equal(respond(stored, 'L03', 'check', 'right').records.L03.correct, true)
  assert.deepEqual(restore('{"recall":{"support":4,"buffering":"3"}}').recall, initial.recall)
})
test('legacy success is preserved without inferring an independent result', () => {
  const record = restore(JSON.stringify({ viewed: ['check'], attempts: 2, correct: true })).records
    .L01
  assert.equal(record.previousSuccess, true)
  assert.equal(record.correct, false)
  assert.equal(record.attempts, 2)
})
