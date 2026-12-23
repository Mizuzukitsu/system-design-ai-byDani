import test from 'node:test'
import assert from 'node:assert/strict'
import {
  assemble,
  comparisons,
  fields,
  stack,
  introductions,
  guide,
  prediction,
  insight,
  keys,
  lesson,
  options,
  outcomes,
  readings,
  selectionId,
} from '../fixtures/C01.ts'
import { complete, initial, parse, respond, restore, route, visit } from './state.ts'

test('the opening traces the contributors before applying the mechanism', () => {
  const steps = lesson.variants[0].steps
  const [overview, roles, tools, turns] = steps
  assert.deepEqual(
    steps.slice(0, 4).map((s) => s.key),
    ['overview', 'roles', 'tools', 'turns'],
  )
  assert.deepEqual(
    overview.events.map((e) => e.actor),
    ['app', 'app', 'app', 'user', 'model', 'app', 'model', 'user'],
  )
  assert.deepEqual(roles.events, overview.events.slice(0, 4))
  assert.deepEqual(
    overview.events.map((e) => e.payload),
    stack.map((s) => s.label),
  )
  let index = -1
  for (const row of stack) {
    const next = overview.transcript.indexOf(row.label)
    assert.ok(next > index)
    index = next
  }
  assert.ok(overview.transcript.includes(lesson.objective))
  assert.match(overview.transcript, /outside.*omitted records.*vault/i)
  assert.match(roles.transcript, /role.*system prompt/i)
  assert.deepEqual(
    tools.events.map((e) => e.actor),
    ['app', 'model', 'app', 'app'],
  )
  assert.match(tools.transcript, /denied.*zero reads/i)
  assert.match(turns.transcript, /token.*next prediction.*weights.*history/i)
  for (const step of steps.slice(0, 4)) {
    assert.doesNotMatch(
      [introductions[step.key], step.transcript, ...readings[step.key].paragraphs].join(' '),
      /lunch|calendar|invit|UTC|\d+:\d+/i,
    )
    assert.deepEqual(step.metrics, [])
  }
})

test('the learner sees the two records before predicting and the outcome only after', () => {
  const steps = lesson.variants[0].steps
  const sources = steps[keys.indexOf('sources')]
  const predict = steps[keys.indexOf('predict')]
  const context = steps[keys.indexOf('context')]
  assert.ok(
    keys.indexOf('sources') < keys.indexOf('predict') &&
      keys.indexOf('predict') < keys.indexOf('context'),
  )
  for (const step of [sources, predict]) {
    assert.match(step.transcript, /12:00.*13:00.*UTC\+2/)
    assert.doesNotMatch(
      [step.transcript, step.explanation, ...readings[step.key].paragraphs].join(' '),
      /14:00|15:00|hour early/,
    )
  }
  assert.ok(predict.transcript.includes(prediction.question))
  assert.equal(prediction.choices.length, 2)
  assert.equal(comparisons.length, 2)
  for (const [index, example] of comparisons.entries()) {
    assert.equal(parseInt(example.start) + 2, parseInt(example.local))
    assert.ok(context.transcript.includes(example.start))
    assert.ok(context.transcript.includes(example.local))
    assert.ok(context.events[index].payload.includes(example.local))
  }
  assert.ok(fields.invite.text.includes(comparisons[1].start))
  assert.ok(outcomes.time.result.includes(comparisons[1].local))
})

test('interview transfer asks for an original example under a new constraint', () => {
  assert.match(lesson.interview.prompt, /handbook.*example of your own/)
  assert.match(guide.rehearsal.constraint, /during a chat/)
  assert.equal(guide.rehearsal.levels.length, 4)
})

test('the inspector counts one marker per included field and never includes a credential', () => {
  const full = assemble(options)
  assert.deepEqual(
    full.rows.map((row) => row.tokens),
    [6, 6, 5, 2, 5],
  )
  assert.equal(full.equation, '6 + 6 + 5 + 2 + 5 = 24 tokens')
  assert.deepEqual(
    assemble([]).included.map((r) => r.key),
    ['rule'],
  )
  assert.deepEqual(assemble(['question', 'question']), assemble(['question']))
  assert.equal(assemble([]).trace.inputTokens, 0)
  assert.equal(assemble(['question']).trace.inputTokens, 12)
  assert.equal(assemble(['question', 'invite', 'tool']).tokens, 22)
  assert.equal(assemble(['question', 'invite', 'tool']).outcome, 'ask')
  assert.equal(assemble(['question', 'invite', 'zone']).outcome, 'time')
  assert.equal(assemble(['question', 'zone', 'tool']).outcome, 'lookup')
  assert.equal(assemble(['question', 'zone']).outcome, 'missing')
  assert.equal(assemble(['invite', 'zone', 'tool']).outcome, 'held')
  for (const { selected, steps } of lesson.variants) {
    const draft = assemble(selected)
    assert.doesNotMatch(draft.contents, /vault|credential|secret|key|12:00/i)
    assert.deepEqual(
      steps[keys.indexOf('build')].events.map((event) => event.payload),
      draft.included.map((row) => row.text),
    )
    for (const row of draft.rows) {
      if (!row.included) assert.deepEqual([row.text, row.tokens], ['', 0])
      assert.equal(
        steps[keys.indexOf('inspect')].transcript.includes(fields[row.key].text),
        row.included,
      )
    }
    const sent = selected.includes('question')
    assert.deepEqual(
      steps[keys.indexOf('reply')].metrics.map((m) => m.value),
      [sent ? draft.tokens : 0, 0],
    )
    assert.equal(
      steps[keys.indexOf('reply')].events.some((e) => e.target === 'model'),
      sent,
    )
    assert.equal(
      steps[keys.indexOf('reply')].transcript.includes(outcomes[draft.outcome].result),
      true,
    )
    assert.equal(
      steps[keys.indexOf('reply')].transcript.includes('15:00'),
      sent && selected.includes('invite') && selected.includes('zone'),
    )
    assert.ok(!steps.some((s) => s.events.some((e) => e.actor === 'vault' || e.target === 'vault')))
    for (const step of steps.slice(0, -1).filter((s) => s.key !== 'predict'))
      assert.ok(step.transcript.includes(insight(step.key, draft)[1]))
  }
})

test('reversing a single choice changes only its own row and the dependent results', () => {
  const weights = { question: 6, invite: 5, zone: 2, tool: 5 }
  for (const { selected } of lesson.variants) {
    const original = assemble(selected)
    for (const key of options) {
      const on = selected.includes(key)
      const next = assemble(on ? selected.filter((value) => value !== key) : [...selected, key])
      assert.equal(next.tokens - original.tokens, weights[key] * (on ? -1 : 1))
      assert.deepEqual(
        next.rows.filter((row) => row.key !== key),
        original.rows.filter((row) => row.key !== key),
      )
    }
  }
})

test('two 19-token requests have the same redacted trace but support different replies', () => {
  const invite = assemble(['question', 'invite', 'zone'])
  const tool = assemble(['question', 'zone', 'tool'])
  assert.deepEqual(invite.trace, {
    template: 'lunch-v3',
    model: 'sim-1',
    status: 'Sent',
    inputTokens: 19,
  })
  assert.deepEqual(invite.trace, tool.trace)
  assert.notEqual(invite.outcome, tool.outcome)
  for (const { selected, steps } of lesson.variants) {
    const payload = steps[keys.indexOf('trace')].events[0].payload
    assert.deepEqual(JSON.parse(payload), assemble(selected).trace)
    assert.doesNotMatch(payload, /UTC|13:00|When is|credential|secret|invite|profile|find event/i)
  }
})

test('all 16 selections have stable links, unchanged opening and a separate unsolved check', () => {
  assert.equal(lesson.variants.length, 16)
  assert.equal(route('C01', 0), '#/learn/C01/overview')
  for (const key of [
    'predict',
    'sources',
    'context',
    'roles',
    'build',
    'inspect',
    'reply',
    'trace',
    'check',
  ]) {
    assert.equal(parse('#/learn/C01/' + key)?.step.key, key)
  }
  assert.equal(lesson.variants[0].id, 'all')
  const baseline = lesson.variants[0].steps
  for (const { id, selected, steps } of lesson.variants) {
    assert.equal(selectionId(selected.slice().reverse()), id)
    assert.deepEqual(
      steps.slice(0, keys.indexOf('build')),
      baseline.slice(0, keys.indexOf('build')),
    )
    assert.deepEqual(steps.at(-1), baseline.at(-1))
    steps.forEach((s, i) => assert.equal(parse(route('C01', i, id))?.step, s))
    const check = steps.at(-1)!
    const clues = [check.transcript, check.events[0].payload, ...readings.check.paragraphs].join(
      ' ',
    )
    assert.match(clues, /16:00 UTC.*UTC\+1.*UTC−4/)
    assert.doesNotMatch(clues, /17:00|12:00|15:00|24 tokens/)
  }
  for (const query of [
    'fields=vault',
    'fields=tool_tool',
    'fields=zone_invite',
    'profile=all',
    'fields=',
  ])
    assert.equal(parse('#/learn/C01/build?' + query), null)
  const saved = keys.reduce((p, _, i) => visit(p, route('C01', i, 'question_invite')), initial)
  assert.equal(complete(saved, 'C01'), false)
  const helped = respond(
    restore(JSON.stringify(respond(saved, 'C01', 'check', 'reveal'))),
    'C01',
    'check',
    'right',
  )
  assert.equal(complete(helped, 'C01'), true)
  assert.equal(helped.records.C01.correct, false)
  assert.equal(respond(helped, 'C01', 'fresh', 'right').records.C01.correct, true)
  assert.deepEqual(helped.records.L07, initial.records.L07)
})
