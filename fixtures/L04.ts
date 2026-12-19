// Each continuation includes its leading space. There are no other tokens in this toy vocabulary.
export const prompt = 'Where should we meet?'
export const prefix = 'At the'
export const draw = 0.72
export const checkDraw = 0.6
export const candidates = [
  { id: 'park', word: 'park', weight: 6 },
  { id: 'cafe', word: 'café', weight: 3 },
  { id: 'pier', word: 'pier', weight: 1 },
]
export const actors = [
  'prompt',
  'prefix',
  'model',
  'distribution',
  'check',
  ...candidates.map((t) => t.id),
]
export const temperatures = [0.5, 1, 2]
export const policies = ['sample', 'greedy'] as const
export type Policy = (typeof policies)[number]
export function percent(value: number) {
  return Number((100 * value).toFixed(1)) + '%'
}
export function tick(value: number) {
  return value.toFixed(3).replace(/0$/, '')
}

// exp(ln(w) / T) = w ** (1 / T). Sum before dividing so the 9/10 boundary is exact
// to the same precision as a draw of 0.90, avoiding 0.6 + 0.3 rounding down.
export function distribution(temperature: number, point = draw) {
  if (!temperatures.includes(temperature)) throw RangeError('Choose a temperature on the dial')
  if (!(point >= 0 && point < 1)) throw RangeError('A draw must be in [0, 1)')
  const weights = candidates.map(({ weight }) => weight ** (1 / temperature))
  const total = weights.reduce((sum, weight) => sum + weight, 0)
  let sum = 0
  const tokens = candidates.map((token, i) => {
    const start = sum / total
    sum += weights[i]
    return {
      ...token,
      logit: Math.log(token.weight),
      probability: weights[i] / total,
      start,
      end: sum / total,
    }
  })
  const sample = tokens.find((token) => point < token.end)!
  const greedy = tokens.reduce((best, token) => (token.logit > best.logit ? token : best))
  return { tokens, temperature, draw: point, total, sample, greedy }
}
export type Distribution = ReturnType<typeof distribution>
const base = distribution(1)
export function runId(policy: Policy, temperature: number) {
  return policy + (temperature === 1 ? '' : temperature < 1 ? '_low' : '_high')
}
export const labels = ['Predict', 'Scores', 'Softmax', 'Decode', 'Tune', 'Check']
export const introductions: Record<string, string> = {
  scores: 'A score tells you how strongly the model favours a token.',
  softmax: 'Softmax turns scores into probabilities that add up to 100%.',
  decode: 'A decoding rule chooses which token comes next.',
  check: 'Use a new draw on the exact boundary. Keep the scores and their order fixed.',
  temperature: 'Temperature controls how much the gaps between scores matter.',
}
const whySoftmax =
  '“Park” leads with a score of about 1.79. But what chance does it have? Softmax compares all the scores and gives each token a share of 100%.'
const whyTemperature =
  'Should “park” have a slight edge or get most of the chances? Temperature controls how strongly softmax favours the leading token.'
export const calculations: Record<string, string[]> = {
  softmax: [
    'We chose scores that make the arithmetic simple. Their exact values are ln(6), ln(3) and ln(1). Here ln means natural logarithm.',
    'First, softmax turns each score into a positive weight. It uses the exponential function, which undoes the logarithm. For example, exp(ln(6)) = 6. Even a score of 0 gives a weight of 1.',
    'Then it divides each weight by the total. Here 6 + 3 + 1 = 10, so “park” gets 6/10, “café” gets 3/10 and “pier” gets 1/10.',
  ],
  temperature: [
    'Divide each score by the temperature before applying softmax. At 1, the scores stay the same. At 0.5, the gaps double. At 2, the gaps halve.',
    'For example, at 0.5 the weights become 6², 3² and 1². The chance of “park” is now 36 ÷ (36 + 9 + 1), or about 78.3%.',
  ],
}
export const goals = [
  'Turn scores into probabilities.',
  'Compare sampling with greedy decoding.',
  'Predict what temperature changes.',
]
export const prediction = {
  question: 'If “park” gets the highest score both times, must both replies say “park”?',
  choices: [
    {
      label: 'Yes, the top score wins',
      feedback:
        'That works for one way of choosing. What if the app gives the other places a chance too?',
    },
    {
      label: 'No, another token could win',
      feedback:
        'Yes. The same scores can lead to different choices. First, see how the model scores the three places.',
    },
  ],
}

const tokens = { name: 'Tokens', value: candidates.length, unit: 'possible next tokens' }
const drawMetric = { name: 'Draw', value: draw, unit: 'unitless draw' }
function metrics(t: number) {
  return [{ name: 'Temperature', value: t, unit: 'unitless divisor' }, drawMetric, tokens]
}
export function scoreLabel(logit: number) {
  return logit === 0 ? '0' : '≈ ' + logit.toFixed(2)
}
const scores = base.tokens.map(({ word, logit }) => word + ' ' + scoreLabel(logit))
function chances({ tokens }: Distribution) {
  return tokens.map((t) => t.word + ' ' + percent(t.probability)).join(', ')
}
function intervals({ tokens }: Distribution) {
  return tokens.map((t) => t.word + ' [' + tick(t.start) + ', ' + tick(t.end) + ')').join(', ')
}
const question =
  'At temperature 1 the draw is exactly 0.60. Which tokens do sampling and greedy decoding choose? Explain which range owns the boundary.'
const first = [
  {
    key: 'predict',
    status: 'Prediction',
    heading: 'Same question, same reply?',
    explanation:
      'Ask “Where should we meet?” twice. Both replies start with “At the”. Our toy model has three possible next tokens. Why might the replies end differently?',
    transcript:
      '“' +
      prompt +
      '” Each reply starts with “' +
      prefix +
      '”. The next token could be “park”, “café” or “pier”. Predict whether the top score must win.',
    events: [{ actor: 'prompt', verb: 'starts a reply with', target: 'prefix', payload: prefix }],
    metrics: [tokens],
  },
  {
    key: 'scores',
    status: 'Mechanism',
    heading: 'Which token leads?',
    explanation:
      'Follow “At the” down. The last position’s vector carries clues from the request and reply so far. The model maps it to one score per possible next token. A score is called a logit. The largest one here is about 1.79.',
    transcript:
      'After “' +
      prefix +
      '”, the model gives each token a logit. ' +
      scores.join(', ') +
      '. The scores are unitless. No token has been chosen. ' +
      whySoftmax,
    events: candidates.map((t, i) => ({
      actor: 'model',
      verb: 'scores',
      target: t.id,
      payload: scores[i],
    })),
    metrics: [tokens, { name: 'Logits', value: candidates.length, unit: 'scores' }],
  },
  {
    key: 'softmax',
    status: 'Mechanism',
    heading: 'What is softmax?',
    explanation:
      'Start at park. The arrow goes from the score (rounded to 1.79) to 6 tickets. The exponential function converts the exact score. Softmax divides by all 6 + 3 + 1 = 10 tickets. So 6 ÷ 10 = 60%. These temporary amounts change with the scores. The model’s trained weights stay fixed.',
    transcript:
      introductions.softmax +
      ' From scores of about 1.79, 1.10 and 0, exponentiating the exact scores gives 6, 3 and 1. These temporary amounts are separate from trained weights. Divide by their total, 10. Imagine 10 equally likely tickets. ' +
      base.tokens
        .map((t) => t.word + ' ' + t.weight + '/' + base.total + ' = ' + percent(t.probability))
        .join(', ') +
      '. Softmax sets the chances. We still need a rule to pick a token.',
    events: base.tokens.map((t) => ({
      actor: t.id,
      verb: 'gets a share of',
      target: 'distribution',
      payload: percent(t.probability),
    })),
    metrics: [tokens, { name: 'Total', value: 100, unit: 'percent' }],
  },
]
function decode(policy: Policy) {
  const sampling = policy === 'sample'
  const chosen = base[policy]
  const reply = prefix + ' ' + chosen.word
  return {
    key: 'decode',
    status: 'Result',
    heading: sampling ? 'Where does the draw land?' : 'Take the highest score',
    explanation: sampling
      ? 'Sampling is like picking a ticket at random. Here we draw a number uniformly between 0 and 1, excluding 1. The café covers 0.60 up to just below 0.90, so it wins at 0.72. Switch to Greedy to compare.'
      : 'Greedy decoding chooses the highest score. It picks “park” and ignores the draw. Sampling picked “café” at 0.72. Both rules started with the same chances.',
    transcript:
      chances(base) +
      '. ' +
      intervals(base) +
      '. Include the left endpoint and exclude the right. ' +
      (sampling
        ? 'The fixed draw ' +
          draw +
          ' falls in the second range. Sampling picks “' +
          chosen.word +
          '”.'
        : 'Greedy ignores the draw ' +
          draw +
          ' and takes the top score for “' +
          chosen.word +
          '”.') +
      ' The reply now reads “' +
      reply +
      '”. ' +
      whyTemperature,
    events: [
      {
        actor: 'distribution',
        verb: sampling ? 'samples' : 'ranks first',
        target: chosen.id,
        payload: reply,
      },
    ],
    metrics: [drawMetric, tokens],
  }
}
function tune(d: Distribution) {
  return {
    key: 'temperature',
    status: 'Experiment',
    heading: 'What is temperature?',
    explanation:
      'Temperature sets how strongly softmax favours the leader. At 1, softmax uses the original scores. Below 1, the gaps grow and “park” gains a bigger share. Above 1, the gaps shrink and the chances get closer. The ranking stays the same.',
    transcript:
      introductions.temperature +
      ' Lower values favour the leader. Higher values spread the chances more evenly. Temperature ' +
      d.temperature +
      '. ' +
      chances(d) +
      '. ' +
      intervals(d) +
      '. Include the left endpoint and exclude the right. With the same draw of ' +
      draw +
      ', sampling picks “' +
      d.sample.word +
      '”. Greedy picks “' +
      d.greedy.word +
      '”. ' +
      insight('temperature', d)[1],
    events: policies.map((policy) => ({
      actor: 'distribution',
      verb: policy,
      target: d[policy].id,
      payload: prefix + ' ' + d[policy].word,
    })),
    metrics: metrics(d.temperature),
  }
}
const check = {
  key: 'check',
  status: 'Quick check',
  heading: 'Which places win?',
  explanation: question,
  transcript: 'After “' + prefix + '”, the shares in order are ' + chances(base) + '. ' + question,
  events: [
    { actor: 'distribution', verb: 'asks for both results', target: 'check', payload: question },
  ],
  metrics: metrics(1).map((m) => (m === drawMetric ? { ...m, value: checkDraw } : m)),
}
export function insight(key: string, d: Distribution) {
  switch (key) {
    case 'scores':
      return ['Why use softmax?', whySoftmax]
    case 'softmax':
      return [
        'Imagine a ticket draw',
        'Imagine 10 equally likely tickets. Six say “park”, three say “café” and one says “pier”. The 60% tells us the chance of drawing “park”. It says nothing about whether the park is open.',
      ]
    case 'decode':
      return ['Why change temperature?', whyTemperature]
    default:
      if (d.temperature === 1)
        return [
          'Predict before you try',
          'At 1, “park” has a 60% chance. If you lower the temperature to 0.5, will its share grow enough to cover the same draw of 0.72?',
        ]
      return [
        'Compared with 1',
        'The share for “park” ' +
          (d.temperature < 1 ? 'rose' : 'fell') +
          ' from 60% to ' +
          percent(d.tokens[0].probability) +
          '. ' +
          (d.sample === d.greedy
            ? 'The draw now falls inside “park”. Both rules agree. Rounding makes the displayed shares add up to 100.1%.'
            : 'The draw still lands in “café”. “Park” still ranks first.'),
      ]
  }
}
function variant(policy: Policy, temperature: number) {
  const d = distribution(temperature)
  return {
    id: runId(policy, temperature),
    label: (policy === 'sample' ? 'Sampling' : 'Greedy') + ' · Temperature ' + temperature,
    settings: { kind: 'decoding' as const, policy, temperature, draw },
    steps: [...first, decode(policy), tune(d), check],
  }
}
export const lesson = {
  id: 'L04',
  section: 'LLM',
  title: 'Predicting the next token',
  objective: 'Try two ways to choose a token from the same scores.',
  prerequisites: ['L03'],
  sources: ['GEN', 'SAMPLE'],
  scene: 'token-distribution',
  assumptions: [
    'Each place name, including its leading space, is one token here. These are the only three options. The prompt, reply so far and toy scores stay fixed. All numbers are unitless.',
    'For a score s and a positive temperature T, the temporary weight is exp(s / T). Divide by the sum of all three weights. At T = 0.5 the weights are 36, 9 and 1. At T = 2 they are the square roots of 6, 3 and 1. The model’s learned parameters stay fixed.',
    'We use a uniform draw on [0, 1) and keep the tokens in the order shown. Each interval includes its lower bound and excludes its upper bound. The diagram rounds percentages to one decimal place and boundaries to three decimals when needed. The choice uses unrounded values.',
  ],
  variants: [1, ...temperatures.filter((t) => t !== 1)].flatMap((t) =>
    policies.map((policy) => variant(policy, t)),
  ),
  check: {
    question,
    answers: [
      {
        label: 'Sample park, greedy park',
        correct: false,
        feedback:
          'The biggest share wins under greedy decoding. Sampling can pick a smaller share. Which side of the boundary includes 0.60?',
      },
      {
        label: 'Sample café, greedy park',
        correct: true,
        feedback:
          'The first range ends just before 0.60. The café starts at 0.60, so it gets the boundary draw. Greedy takes “park” at 60%. Neither rule checks whether a place is open.',
      },
      {
        label: 'Sample park, greedy café',
        correct: false,
        feedback:
          'The two rules are reversed here. Sampling uses the draw. Greedy ignores the draw and takes the highest score.',
      },
    ],
  },
  interview: {
    prompt:
      'A meeting assistant must suggest an open venue. One team wants variety and another wants consistent replies. How would you compare sampling and greedy decoding? What would change your choice?',
    expected:
      'Give both rules the same prompts, model version and opening hours. Repeat each prompt under both rules, since provider execution can vary. Count distinct venues per prompt and correct suggestions per attempt separately. A consistently closed venue scores poorly even if the answer never changes. If both rules meet the accuracy target, choose sampling for variety or greedy for consistency. If either suggests closed venues too often, filter against current hours before offering a choice and retest.',
  },
}
export const keys = lesson.variants[0].steps.map((s) => s.key)
export const guide = {
  query: 'run',
  goalSteps: ['softmax', 'decode', 'temperature'],
  revisit: 'decode',
  retry: 'Try the draw again',
  bridge:
    'One choice extends the input. Who makes the following choice, and when does the reader see it?',
  score: 'Compares variety and correctness separately on repeated, matched prompts.',
  notes: {
    title: 'How does the model choose?',
    paragraphs: [
      'Softmax answers “How likely is each token?” Temperature sets how much the differences in the scores matter before softmax calculates the chances. A decoding rule answers “Which token will we use?”',
      'The model turns the final vector for the text so far into one score per token. A decoding rule decides which token joins the reply. A new draw can change a sampled reply even if the model gives exactly the same scores.',
      'The exponential function exp undoes a natural logarithm. For example, exp(ln(6)) = 6. Dividing every score by the same positive temperature keeps the scores in the same order. Greedy decoding can take the largest score directly.',
      'Replay shows the same draw again. To measure variability in an application, repeat each prompt with fresh draws and compare results against evidence such as the venue’s opening hours.',
    ],
    references: ['Hugging Face · Text generation', 'Hugging Face · Greedy search and sampling'],
  },
}

export const readings = {
  predict: {
    title: 'What stays fixed across the two runs?',
    paragraphs: [
      'Both runs start with the same question, the same words “At the” and the same three scores. Each place name includes its leading space.',
      'Consider how a service might use a list of scores. Does the list itself describe a decision rule?',
    ],
  },
  scores: {
    title: 'How does a vector become a score?',
    paragraphs: [
      'Each candidate has a learned pattern of numbers. A simple scoring layer multiplies matching entries of the final vector and that pattern, then adds the products.',
      'For a tiny example, [5, 2] paired with [1, 0] gives 5 × 1 + 2 × 0 = 5. Pair it with [0, 1] instead and the score is 2. The meeting example uses a new set of scores. They can be negative and have no units.',
    ],
  },
  softmax: {
    title: 'Why does a zero score still get a ticket?',
    paragraphs: calculations.softmax,
  },
  decode: {
    title: 'How do the tickets become intervals?',
    paragraphs: [
      'Lay the tickets end to end on a line of length 1. Six tenths belong to park. The next three tenths reach 0.60 + 0.30 = 0.90. The remaining tenth belongs to pier.',
      'A draw of exactly 0.90 goes to pier. Each range includes its left edge and excludes its right edge so a boundary belongs to just one token. A fresh draw can change the sample. Replay keeps it fixed.',
    ],
  },
  temperature: {
    title: 'How much does cooling change the odds?',
    paragraphs: calculations.temperature,
  },
  check: {
    title: 'How should I read the draw?',
    paragraphs: [
      'Keep the places in the order shown. Mark each range on a line from 0 to 1. Decide which rule uses the point on the line and which uses the ranking.',
    ],
  },
}
