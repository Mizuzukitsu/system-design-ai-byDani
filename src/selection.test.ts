import test from 'node:test'
import assert from 'node:assert/strict'
import {
  candidates,
  compare,
  evaluate,
  insight,
  keys,
  lesson,
  price,
  readings,
} from '../fixtures/L07.ts'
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

test('the full bill including failures is divided by useful answers, rounded only for display', () => {
  const { rows } = compare(85)
  assert.deepEqual(
    rows.map(({ successes, misses, p95Ms, cost }) => [successes, misses, p95Ms, cost]),
    [
      [88, 12, 900, 2 / 88],
      [96, 4, 1500, 4 / 96],
    ],
  )
  assert.deepEqual(
    rows.map((row) => price(row.cost)),
    ['€0.0227', '€0.0417'],
  )
  assert.notEqual(rows[1].cost, 4 / 100)
})

test('apply hard limits before comparing cost, including the exact floor and latency boundary', () => {
  const a = candidates[0]
  assert.equal(evaluate({ ...a, p95Ms: 2000 }, 88).eligible, true)
  assert.equal(evaluate({ ...a, p95Ms: 2001 }, 88).eligible, false)
  assert.equal(evaluate({ ...a, leaks: 1 }, 85).eligible, false)
  assert.equal(evaluate(a, 89).eligible, false)
  const none = evaluate({ ...a, successes: 0 }, 0)
  assert.equal(none.eligible, false)
  assert.equal(none.cost, null)
  assert.equal(price(none.cost), 'Undefined')
  for (const invalid of [
    { successes: -1 },
    { successes: 101 },
    { successes: 0.5 },
    { p95Ms: NaN },
    { leaks: -1 },
    { spendEuros: Infinity },
  ])
    assert.throws(() => evaluate({ ...a, ...invalid }, 85), RangeError)
  for (const invalid of [-1, 101, NaN, 85.5]) assert.throws(() => evaluate(a, invalid), RangeError)
})

test('all eleven floors leave observations unchanged and only affect the Choose step', () => {
  const { variants } = lesson
  assert.equal(variants.length, 11)
  const start = compare(85)
  for (const [i, variant] of variants.entries()) {
    const floor = 85 + i
    const expected = floor <= 88 ? 'A' : 'B'
    const result = compare(floor)
    assert.equal(result.best.name, expected)
    assert.deepEqual(
      result.rows.map((row) => row.eligible),
      [floor <= 88, true],
    )
    assert.deepEqual(
      result.rows.map(({ eligible, required, margin, ...evidence }) => evidence),
      start.rows.map(({ eligible, required, margin, ...evidence }) => evidence),
    )
    assert.deepEqual(
      result.rows.map((r) => r.margin),
      [88 - floor, 96 - floor],
    )
    assert.deepEqual(
      result.rows.map((r) => r.spareMs),
      [1100, 500],
    )
    assert.equal(variant.floorPercent, floor)
    assert.equal(variant.id, String(floor))
    for (const [index, step] of variant.steps.entries()) {
      const scene = parse(route('L07', index, variant.id))!
      assert.equal(scene.step, step)
      if (step.key === 'choose') {
        assert.equal(step.events[0].target, expected)
        assert.deepEqual(step.metrics.map(metricValue), [floor + '%', '2 s'])
        assert.match(step.transcript, /88 of 100.*96 of 100.*0.9 s.*1.5 s.*€0.0227.*€0.0417/)
      } else assert.deepEqual(step, variants[0].steps[index])
    }
  }
  for (const query of [
    'floor=84',
    'floor=96',
    'floor=088',
    'floor=90.5',
    'run=90',
    'floor=90&floor=91',
  ])
    assert.equal(parse('#/learn/L07/choose?' + query), null)
})

test('each step explains its visual and the worked comparisons use the full observations', () => {
  assert.deepEqual(Object.keys(readings), keys)
  const [a, b] = candidates
  const marginal = (b.spendEuros - a.spendEuros) / (b.successes - a.successes)
  assert.equal(marginal, 0.25)
  assert.match(readings.cost.paragraphs.join(' '), /€2 ÷ 8 = €0\.25 per extra correct reply/)
  assert.match(insight('cost', 85)[1], /€0\.0189/)
  assert.match(readings.trials.paragraphs[0], /96 − 88 = 8/)
  assert.deepEqual(
    candidates.map((c) => evaluate({ ...c, p95Ms: c.p95Ms + 600 }, 85).eligible),
    [true, false],
  )
  assert.match(readings.time.paragraphs.at(-1)!, /0\.5 s.*2 s and just meet.*1\.4 s/)
  assert.match(insight('choose', 88)[1], /exactly on the line/)
  assert.match(insight('choose', 89)[1], /1 answer short/)
  assert.match(insight('choose', 95)[1], /7 answers short.*1 answer to spare/)
  assert.doesNotMatch(readings.check.paragraphs.join(' '), /€0\.|Only model B|choose B|B qualifies/)
})

test('prediction and check withhold the solution, a revisit restores the floor without an attempt', () => {
  const { variants, check } = lesson
  const steps = variants[0].steps
  assert.doesNotMatch(steps[0].transcript, /88|96|qualif|€0\./)
  const assessment = steps.at(-1)!
  assert.deepEqual(assessment.metrics.map(metricValue), ['95%', '2 s'])
  assert.doesNotMatch(assessment.transcript, /€0\.|Only model B|choose B|B qualifies/)
  assert.equal(check.answers.filter((a) => a.correct).length, 1)
  assert.match(
    check.answers.find((a) => a.correct)!.feedback,
    /1\.5 s.*7 answers short.*2\.1 s.*0\.1 s.*Neither qualifies/,
  )
  const seen = keys.reduce((p, _, i) => visit(p, route('L07', i, '94')), initial)
  const revisited = visit(seen, '#/learn/L07/choose?floor=94')
  assert.deepEqual(restore(JSON.stringify(revisited)), revisited)
  assert.equal(revisited.records.L07.attempts, 0)
  assert.equal(complete(revisited, 'L07'), false)
  assert.equal(complete(updateRecord(revisited, 'L07', { attempts: 1 }), 'L07'), true)
  assert.deepEqual(revisited.records.L06, initial.records.L06)
})
