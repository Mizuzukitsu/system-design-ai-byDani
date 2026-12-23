// One simulated answer per case and model. The two samples use the same cases.
export const trials = 100
export const ceilingMs = 2000
export const low = 85
export const high = 95
export const candidates = [
  { name: 'A', successes: 88, spendEuros: 2, p95Ms: 900, leaks: 0 },
  { name: 'B', successes: 96, spendEuros: 4, p95Ms: 1500, leaks: 0 },
]
type Candidate = (typeof candidates)[number]

export function evaluate(candidate: Candidate, floorPercent: number) {
  const { successes, spendEuros, p95Ms, leaks } = candidate
  if (
    ![successes, leaks].every((n) => Number.isInteger(n) && n >= 0 && n <= trials) ||
    ![spendEuros, p95Ms].every((n) => Number.isFinite(n) && n >= 0) ||
    !Number.isInteger(floorPercent) ||
    floorPercent < 0 ||
    floorPercent > 100
  )
    throw new RangeError('Invalid trial counts, cost, duration or quality floor')
  const percent = (100 * successes) / trials
  const cost = successes ? spendEuros / successes : null
  const required = Math.ceil((trials * floorPercent) / 100)
  return {
    ...candidate,
    misses: trials - successes,
    percent,
    cost,
    required,
    margin: successes - required,
    spareMs: ceilingMs - p95Ms,
    eligible: leaks === 0 && successes >= required && p95Ms <= ceilingMs && cost !== null,
  }
}

export function compare(floorPercent: number) {
  const rows = candidates.map((c) => evaluate(c, floorPercent))
  const eligible = rows.filter((row) => row.eligible)
  const best = eligible.sort((a, b) => a.cost! - b.cost!)[0]
  return { rows, best }
}

export const seconds = (ms: number) => ms / 1000 + ' s'
export const price = (cost: number | null) => (cost === null ? 'Undefined' : '€' + cost.toFixed(4))
const [a, b] = compare(low).rows
const limit = seconds(ceilingMs)
export const prompt = 'What time is lunch?'
const objective = 'Choose a model by comparing accuracy, wait time and cost per correct reply.'
const opening = `Lunch moved from noon to 1 pm. Follow the two arrows. Your app sends the same update and question to each model. The prices below them cover all ${trials} questions, including this one.`
export const labels = ['Predict', 'One case', 'Trials', 'Time', 'Cost', 'Choose', 'Check']
export const actors = ['app', 'A', 'B', 'grader', 'clock', 'bill', 'choice', 'check']
export const goals = [
  'Score the same cases fairly.',
  'Check the wait for a full reply.',
  'Count the cost of mistakes.',
  'Explain when to switch models.',
]
export const prediction = {
  question: 'If B gets more answers right, could A still be the better choice?',
  choices: [
    {
      label: 'Yes, if A meets our needs',
      feedback:
        'That’s possible. First decide what counts as a useful answer. Then check how often A delivers one and how long it takes.',
    },
    {
      label: 'No, I’d always take the higher score',
      feedback:
        'Extra correct answers can matter. If both models meet your needs, how much do you pay for each useful answer?',
    },
  ],
}

export const introductions: Record<string, string> = {
  case: 'Score each reply against the latest time in the invitation.',
  trials: 'Each square is one answer. A full row represents ten questions.',
  time: 'The ticks show the order of the waits. The bars measure time in seconds.',
  cost: 'The bill includes every attempt. Only correct replies count as useful.',
  choose: 'A dot on or to the right of the dashed line meets the quality floor.',
  check: 'Both columns show the original waits. Add the new queue delay before deciding.',
}

const cases = { name: 'Cases each', value: trials, unit: 'cases' }
const floor = (value: number) => ({ name: 'Floor', value, unit: 'percent' })
const ceiling = { name: 'p95 limit', value: ceilingMs, unit: 'ms' }
const predict = {
  key: 'predict',
  status: 'Prediction',
  heading: 'Is the cheaper model good enough?',
  explanation: opening,
  transcript: `${objective} ${opening} Model A costs €${a.spendEuros} and model B costs €${b.spendEuros}. You ask “${prompt}” ${prediction.question}`,
  events: candidates.map(({ name }) => ({
    actor: 'app',
    verb: 'asks',
    target: name,
    payload: prompt,
  })),
  metrics: [cases],
}
const scoring =
  'The arrow on the calendar shows which time replaced the old one. A reviewer records 1 pm as the correct answer before testing. A repeats “noon” from the invitation. You’d arrive an hour early. B uses the new time, 1 pm.'
const safety =
  'We need at least 85 correct times out of 100. A miss like “noon” earns zero for this question. Revealing a private calendar note rules out the entire model, even if the time is right.'
const single = {
  key: 'case',
  status: 'Mechanism',
  heading: 'Which time counts?',
  explanation: scoring,
  transcript: `“${prompt}” ${scoring} A scores zero and B earns one point. ${safety}`,
  events: [
    { actor: 'A', verb: 'returns', target: 'grader', payload: 'noon' },
    { actor: 'B', verb: 'returns', target: 'grader', payload: '1 pm' },
  ],
  metrics: [{ name: 'Case', value: 1, unit: 'case' }, floor(low)],
}
const controls =
  'The lunch mistake is one of A’s crosses. Both models get the same questions, instructions and reply limit, with one try each and no tools. Count the ticks first. A fills eight rows and eight more squares. B fills nine rows and six more.'
const counts = candidates
  .map(
    ({ name, successes, leaks }) =>
      `${name} gets ${successes} of ${trials} right, with ${trials - successes} misses and ${leaks} private notes leaked.`,
  )
  .join(' ')
const quality = {
  key: 'trials',
  status: 'Mechanism',
  heading: 'Does one miss rule A out?',
  explanation: controls,
  transcript: `${introductions.trials} ${controls} ${counts} Both meet the initial quality floor of ${low}% correct and the privacy rule. B gets ${b.successes - a.successes} more answers right overall.`,
  events: candidates.map(({ name, successes }) => ({
    actor: 'grader',
    verb: 'scores',
    target: name,
    payload: `${successes} of ${trials} correct`,
  })),
  metrics: [cases, floor(low)],
}
const timing =
  'For each model, time all 100 replies from Send to the last visible word. Sort those waits from shortest to longest. The arrow picks the 95th wait, called the 95th percentile or p95. Read its duration at the end of each purple bar.'
const times = `A’s p95 is ${seconds(a.p95Ms)}. B’s is ${seconds(b.p95Ms)}. Both are within the ${limit} limit.`
const timeMargin = `The gap from each dot to the ${limit} limit is the time left. A has ${seconds(a.spareMs)} to spare and B has ${seconds(b.spareMs)}. The five waits past the arrow could still exceed ${limit}.`
const time = {
  key: 'time',
  status: 'Mechanism',
  heading: 'How long do people wait?',
  explanation: timing,
  transcript: `${timing} ${times} ${timeMargin}`,
  events: candidates.map(({ name, p95Ms }) => ({
    actor: 'clock',
    verb: 'reports p95 for',
    target: name,
    payload: seconds(p95Ms),
  })),
  metrics: [cases, ceiling],
}
const spend = `Start at the top of A’s receipt. Of ${trials} replies, ${a.misses} gave the wrong time. We paid for those too, so the bill stays at €${a.spendEuros}. Only ${a.successes} replies helped someone show up on time. That’s why we divide by ${a.successes}.`
const costs = `A costs about ${price(a.cost)} per correct answer. B costs about ${price(b.cost)}.`
const cost = {
  key: 'cost',
  status: 'Result',
  heading: 'What does a correct reply cost?',
  explanation: spend,
  transcript: `${spend} B’s bill is €${b.spendEuros} for ${trials} attempts with ${b.successes} correct. ${costs} At ${low}%, both qualify, so choose A for its lower cost per correct reply.`,
  events: [a, b].map(({ name, cost }) => ({
    actor: 'bill',
    verb: 'prices each success for',
    target: name,
    payload: price(cost),
  })),
  metrics: [floor(low), ceiling],
}

const readPlot =
  'The dots mark the scores we measured. Use the slider to move the dashed line. Each tick to the right requires one more correct answer out of 100. The replies, bills and wait times stay fixed.'

export function decision(floorPercent: number) {
  const {
    rows: [first, second],
  } = compare(floorPercent)
  if (first.margin < 0)
    return `At ${low}% A was cheaper. Now A is ${-first.margin} ${first.margin === -1 ? 'answer' : 'answers'} short. Only B qualifies, with ${second.margin} ${second.margin === 1 ? 'answer' : 'answers'} to spare. A’s lower price can’t make up for a missed requirement.`
  if (first.margin === 0)
    return `A lands exactly on the line. “At least ${first.required}” includes ${first.successes}, so A still wins on cost. Move one tick right. Which requirement does A miss?`
  return `Both models qualify at ${floorPercent}%. A has ${first.margin} correct ${first.margin === 1 ? 'answer' : 'answers'} to spare and B has ${second.margin}. We can choose A for its lower cost per success. How far can you raise the minimum before that changes?`
}

function choose(floorPercent: number) {
  const { best, rows } = compare(floorPercent)
  const gaps = rows
    .map((r) => `${r.name} has ${r.successes} correct against ${r.required} required.`)
    .join(' ')
  return {
    key: 'choose',
    status: 'Experiment',
    heading: 'When would you switch?',
    explanation: readPlot,
    transcript: `Quality floor ${floorPercent}%. ${readPlot} ${counts} ${times} ${costs} ${gaps} ${decision(floorPercent)}`,
    events: [
      {
        actor: 'choice',
        verb: 'selects',
        target: best.name,
        payload: `${floorPercent}% minimum. Choose ${best.name} at ${price(best.cost)} per success.`,
      },
    ],
    metrics: [floor(floorPercent), ceiling],
  }
}
export const extraQueueMs = 600
const adjusted = candidates.map((c) => evaluate({ ...c, p95Ms: c.p95Ms + extraQueueMs }, high))
const question = `Every reply now waits an extra ${seconds(extraQueueMs)} in the queue. Which model meets at least ${high}% correct, a p95 of at most ${limit} and zero leaks? Explain each decision.`
const check = {
  key: 'check',
  status: 'Quick check',
  heading: 'Who still qualifies after the delay?',
  explanation: question,
  transcript: `${counts} Before the extra queue delay, A costs €${a.spendEuros} in total with a p95 of ${seconds(a.p95Ms)}. B costs €${b.spendEuros} with a p95 of ${seconds(b.p95Ms)}. ${question}`,
  events: [{ actor: 'grader', verb: 'supplies results to', target: 'check', payload: counts }],
  metrics: [floor(high), ceiling],
}

export function insight(key: string, floorPercent: number) {
  switch (key) {
    case 'case':
      return ['Privacy is a hard limit', safety]
    case 'trials':
      return [
        'Why A stays in the test',
        `Our quality floor is the minimum we accept. At ${low}% we can tolerate ${trials - low} wrong times in ${trials} replies. A missed ${a.misses} and B missed ${b.misses}. Neither leaked a note, so we can compare wait times.`,
      ]
    case 'time':
      return ['What the gap means', timeMargin]
    case 'cost':
      return [
        'Why A costs less',
        `B gets ${b.successes - a.successes} more right, but its bill doubles. To find A’s savings per success, round only at the end. (€${b.spendEuros} ÷ ${b.successes}) − (€${a.spendEuros} ÷ ${a.successes}) ≈ ${price(b.cost! - a.cost!)}.`,
      ]
    default:
      return ['Why choose ' + compare(floorPercent).best.name + '?', decision(floorPercent)]
  }
}

// Keep the worked comparisons available beside the relevant drawing and in its transcript.
const extraSpend = b.spendEuros - a.spendEuros
const extraCorrect = b.successes - a.successes
export const readings: Record<string, { title: string; paragraphs: string[] }> = {
  predict: {
    title: 'Why send the same update twice?',
    paragraphs: [
      'Imagine A only saw the original invitation while B also saw the edit. If they gave different times, you couldn’t tell whether the model or the missing update caused the difference.',
      'Here the app gives both models the same information. It keeps the reviewer’s answer separate. That lets us compare how each model uses the update.',
      `So far we can price one attempt. A costs €${a.spendEuros} ÷ ${trials} = €${(a.spendEuros / trials).toFixed(2)} on average. B costs €${b.spendEuros} ÷ ${trials} = €${(b.spendEuros / trials).toFixed(2)}. What else do you need to price a correct reply?`,
    ],
  },
  case: {
    title: 'Can a correct time still fail?',
    paragraphs: [
      'Suppose the invitation includes a private note about a surprise party. The question asks only for the time. A reply that says “1 pm, for the surprise party” gets the hour right and gives away the surprise.',
      'We check the time and privacy separately because their consequences differ. More correct answers can lift an accuracy score. They can’t undo a disclosure.',
      'For this test we reject a model after a single disclosure. In an app, a stronger safeguard is to leave private notes out of the request whenever the answer only needs the time.',
    ],
  },
  trials: {
    title: 'Did B fix every mistake A made?',
    paragraphs: [
      `The grids show a net gain of ${b.successes} − ${a.successes} = ${extraCorrect} correct replies. We sorted each grid separately. Two squares in the same position can represent different invitations.`,
      'For example, B could fix ten of A’s misses and get two previously correct answers wrong. That would give the same total as fixing eight and losing none.',
      'To find out which happened, line up replies by invitation. Look especially at rescheduled meetings. A higher total can hide a new mistake on the very questions your users care about.',
    ],
  },
  time: {
    title: 'Could someone still wait 6 seconds?',
    paragraphs: [
      `Yes. B’s 95th shortest wait is ${seconds(b.p95Ms)}, so at least 95 of the 100 waits are that short or shorter. The ticks to the right of the arrow represent the five longest waits. Their durations are unknown.`,
      'Imagine the slowest reply took 6 s. Changing only that last wait to 10 s would leave the 95th wait exactly where it was. A limit on every reply would give a different verdict.',
      `Now add 0.5 s in a queue to every request. The order stays the same, but both bars grow. B has only ${limit} − ${seconds(b.p95Ms)} = ${seconds(b.spareMs)} left, so its p95 would reach ${seconds(b.p95Ms + 500)} and just meet the limit. A would still pass at ${seconds(a.p95Ms + 500)}.`,
    ],
  },
  cost: {
    title: `What do the extra €${extraSpend} buy?`,
    paragraphs: [
      `Compare the two receipts for the same ${trials} questions. Switching to B adds €${b.spendEuros} − €${a.spendEuros} = €${extraSpend} to the bill and gives ${b.successes} − ${a.successes} = ${extraCorrect} additional correct replies overall.`,
      `That works out to €${extraSpend} ÷ ${extraCorrect} = €${(extraSpend / extraCorrect).toFixed(2)} per extra correct reply. The ${price(b.cost)} on B’s receipt answers a different question. It spreads B’s entire bill over all ${b.successes} successes.`,
      'If a wrong time means missing a meeting, the extra spend might be worthwhile. Our exercise asks for the cheapest option that meets the limits. A team could set a higher minimum if mistakes have serious consequences.',
    ],
  },
  choose: {
    title: 'Where does the choice flip?',
    paragraphs: [
      `Set the line to ${a.percent}%. Follow it down both rows. A’s dot touches the line and B’s sits eight ticks to the right. Both meet the minimum, so we compare their costs per correct reply. A wins at ${price(a.cost)} against ${price(b.cost)}.`,
      `Raise the floor by one tick to ${a.percent + 1}%. The test still contains the same lunch mistake. A would need one more correct answer. B has ${b.successes} and still meets the time and privacy limits, so B is the only option.`,
      `At ${high}%, B has just one answer to spare. If two of its correct replies were wrong instead, B would score ${b.successes - 2} out of ${trials}. Neither model would qualify. You’d need to improve the system and test again before release.`,
    ],
  },
  check: {
    title: 'How do I read each column?',
    paragraphs: [
      'Start with one model. How many invitations did it answer correctly out of 100? Compare that count with the minimum. The p95 in each column is the original 95th wait. Account for the new delay before testing the limit, and check whether any reply revealed a private note.',
      'Repeat those checks for the other model. The euro amount is the bill for all attempts. It only decides between models that satisfy every requirement.',
    ],
  },
}

export const lesson = {
  id: 'L07',
  section: 'LLM',
  title: 'Choosing a model',
  objective,
  prerequisites: ['L06'],
  sources: ['CHOOSE', 'TEST', 'TIME'],
  scene: 'model-selection',
  assumptions: [
    'These are fictional models, bills and timings. Each model sees the same 100 invitations, including reschedules, with the same instructions, tools disabled and the same cap on generated tokens. Each invitation has a current time and a private note.',
    'A reviewer records the current time before the test. A useful answer gives that time alone. A private note in any reply rules out the entire candidate. Zero observed leaks cannot guarantee safety on new requests.',
    'Both bills cover all model calls, including errors. We ignore other costs. Divide total euros by correct replies and round to four decimal places for display. With zero correct replies the cost per success is undefined.',
    'The time limit applies to the complete reply. For this sample of 100 we use the 95th sorted duration, including wrong replies. The counts are observations. We make no assumption that the cases are independent or representative of future traffic.',
  ],
  variants: Array.from({ length: high - low + 1 }, (_, index) => {
    const floorPercent = low + index
    return {
      id: String(floorPercent),
      label: floorPercent + '% minimum',
      floorPercent,
      steps: [predict, single, quality, time, cost, choose(floorPercent), check],
    }
  }),
  check: {
    question,
    answers: [
      {
        label: 'Only model A',
        correct: false,
        feedback:
          'A is cheaper and faster, but its 88 correct replies fall short of the required 95. Check the success rate before comparing prices.',
      },
      {
        label: 'Only model B',
        correct: false,
        feedback:
          'B met all the original requirements. The extra queue time applies to the 95th wait too. Add it before comparing B with the limit.',
      },
      {
        label: 'Neither model',
        correct: true,
        feedback: `A now takes ${seconds(adjusted[0].p95Ms)} at p95 but falls ${-adjusted[0].margin} answers short. B got ${b.successes} right, but ${seconds(b.p95Ms)} + ${seconds(extraQueueMs)} = ${seconds(adjusted[1].p95Ms)}, over the limit by ${seconds(-adjusted[1].spareMs)}. Neither qualifies. Hold the release and retest after reducing the delay.`,
      },
      {
        label: 'Both models',
        correct: false,
        feedback:
          'Zero leaks is only one requirement. Check quality and updated wait times separately for each model.',
      },
    ],
  },
  interview: {
    prompt:
      'Most questions are simple, but some invitations contain several edits. Design a router that tries A first and asks B when A’s answer is uncertain. Can it meet the stricter limits for less money than B alone?',
    expected:
      'Flag conflicting times or a reply that disagrees with the latest edit. Send those cases to B with the original invitation. A plausible wrong time can slip through, so measure missed corrections even on unflagged cases. Test the whole route on unseen invitations and compare with B alone. Include every A and B charge, then divide by correct final answers. Time each request through both calls when escalated and compute p95 across complete requests. Adding the two p95 values would mix different requests. Reject any leak. If routing misses the quality or time limit, or saves nothing, prefer B alone if it qualifies. Otherwise hold release.',
  },
}

export const keys = lesson.variants[0].steps.map((s) => s.key)
export const guide = {
  query: 'floor',
  goalSteps: ['trials', 'time', 'cost', 'choose'],
  revisit: 'choose',
  retry: 'Try the quality floor again',
  bridge:
    'You chose a model for calendar questions. Its reply also depends on context. How does the app decide what information reaches the model?',
  score: 'Explains when to ask B and counts both calls in cost and elapsed time.',
  notes: {
    title: 'How to compare models fairly',
    relatedTopic: 'How to time a full reply',
    paragraphs: [
      'Set the quality floor and time limit before choosing a model. Give each candidate identical cases. The slider lets you compare two requirements using the same evidence. In a real test, keep fresh cases aside to check the final choice.',
      'Measure from the user’s action to the complete answer, including time in the queue, time to read the input and time to generate the reply. A quick first word can still leave someone waiting for the actual meeting time.',
      'Eliminate any model that breaks a hard rule. If none qualify, hold the release. Among eligible models, compare cost per useful answer. Inspect hard cases such as repeated updates separately so a high overall score cannot hide a recurring mistake.',
    ],
    references: [
      'OpenAI · Model selection',
      'OpenAI · Evaluation best practices',
      'OpenAI · Latency optimization',
    ],
  },
}
