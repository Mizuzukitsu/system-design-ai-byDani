// One toy decoder head. The lookup, position offsets and percentages are teaching inputs.
type Vector = [number, number]
const vocabulary = {
  river: { id: 11, embedding: [8, 0] },
  savings: { id: 12, embedding: [0, 8] },
  bank: { id: 17, embedding: [2, 2] },
  nearby: { id: 21, embedding: [3, 0] },
} satisfies Record<string, { id: number; embedding: Vector }>
type Word = keyof typeof vocabulary
export const clues = ['river', 'savings'] as const
const offsets: Vector[] = [
  [0, 0],
  [0, 2],
  [0, 4],
]

// Scalar query and keys at “bank”. Position 3 uses a separate illustrative mix.
export const query = 1
export const matchKeys = [1, 1]
export const matches = matchKeys.map((key) => key * query)
const strengths = matches.map((score) => Math.exp(score))
const totalStrength = strengths.reduce((sum, n) => sum + n, 0)
const shares = strengths.map((n) => (100 * n) / totalStrength)
const percentages = [[100], shares, [25, 25, 50]]
export const positions = percentages.map((_, i) => i + 1)
export function vector(pair: Vector) {
  return '[' + pair.join(', ') + ']'
}

export function trace(clue: (typeof clues)[number], position: number, later = true) {
  const words: Word[] = [clue, 'bank']
  if (later) words.push('nearby')
  if (!Number.isInteger(position) || position < 1 || position > words.length)
    throw Error('Select a position in the phrase')
  const tokens = words.map((word, i) => {
    const { id, embedding } = vocabulary[word]
    const offset = offsets[i]
    const value: Vector = [embedding[0] + offset[0], embedding[1] + offset[1]]
    const masked = i >= position
    const weight = masked ? 0 : percentages[position - 1][i]
    return { word, id, embedding, offset, value, masked, weight }
  })
  const output = tokens.reduce<Vector>(
    ([x, y], { value, weight }) => [x + (value[0] * weight) / 100, y + (value[1] * weight) / 100],
    [0, 0],
  )
  return { clue, tokens, selected: tokens[position - 1], output }
}
export type Row = ReturnType<typeof trace>
export function rows(key: string, variant: string) {
  const experiment = key === 'mask'
  return clues.map((clue) => trace(clue, experiment ? Number(variant) : 2, experiment))
}

export const labels = [
  'Predict',
  'Look up',
  'Position',
  'Match',
  'Attend',
  'Score',
  'Mask',
  'Check',
]
export const goals = [
  'Look up a token’s starting vector.',
  'Explain how attention mixes clues.',
  'Trace a change in the next-token scores.',
  'Identify which positions can contribute.',
]
export const prediction = {
  question: 'Does the model give “bank” the same starting numbers in both phrases?',
  choices: [
    {
      label: 'Yes, the token is the same',
      feedback:
        'Exactly. Select either “bank” to look up its starting numbers. When can the two results differ?',
    },
    {
      label: 'No, the meanings differ',
      feedback:
        'You already used the first word as a clue. Select “bank” to see what the model gets before it combines the words.',
    },
  ],
}

function counts(tokens: number, position?: number, masked?: number) {
  return [
    { name: 'Tokens/row', value: tokens, unit: 'tokens per phrase' },
    ...(position === undefined
      ? []
      : [{ name: 'Position', value: position, unit: 'token index from 1' }]),
    ...(masked === undefined
      ? []
      : [{ name: 'Masked/row', value: masked, unit: 'tokens per phrase' }]),
  ]
}
const { id, embedding, offset, value } = trace('river', 2).selected
const lookup = 'ID ' + id + ' → ' + vector(embedding)
const sum = vector(embedding) + ' + ' + vector(offset) + ' = ' + vector(value)
const phrases = '“river bank” and “savings bank”'
const first = [
  {
    key: 'predict',
    status: 'Prediction',
    heading: 'Which bank?',
    explanation:
      'A river bank is an edge of land. A savings bank handles money. Look at the two outlined tiles. In this example each word is one token.',
    transcript:
      'Compare ' +
      phrases +
      '. Predict whether “bank” starts with the same numbers. Select either “bank” or choose Next to look it up.',
    events: clues.map((clue) => ({
      actor: clue,
      verb: 'precedes',
      target: 'bank',
      payload: clue + ' bank',
    })),
    metrics: [{ name: 'Phrases', value: clues.length, unit: 'phrases' }, ...counts(2)],
  },
  {
    key: 'embed',
    status: 'Mechanism',
    heading: 'One ID, one lookup',
    explanation:
      'Start at either “bank” tile. Our tokenizer gives it ID ' +
      id +
      ' in both phrases. Like a row number in a table, the ID selects the token’s embedding, a vector (an ordered list of learned numbers).',
    transcript:
      'In both phrases, “bank” is token 2. The model retrieves the same embedding twice. ' +
      lookup +
      '.',
    events: [{ actor: 'bank', verb: 'looks up', target: 'embedding', payload: lookup }],
    metrics: counts(2, 2),
  },
  {
    key: 'position',
    status: 'Mechanism',
    heading: 'Where is “bank”?',
    explanation:
      'The circles mark word order. To tell positions apart, this model adds [0, 0] at the first tile and [0, 2] at the second. Follow “bank” down. Its second entry grows from 2 to 4 in both rows.',
    transcript:
      'Position 1 adds [0, 0]. At position 2 both copies of “bank” get the same position signal. ' +
      sum +
      '.',
    events: [{ actor: 'embedding', verb: 'adds position to form', target: 'value', payload: sum }],
    metrics: counts(2, 2),
  },
]
// A reveal shows the allowed prefix at one position, even for an already supplied prompt.
export function prefix(words: readonly string[], position: number) {
  if (!Number.isInteger(position) || position < 1 || position > words.length)
    throw Error('Select a position in the phrase')
  return words.slice(0, position)
}
function mix(row: Row) {
  const parts = row.tokens
    .filter((t) => !t.masked)
    .map((t) => t.word + ' ' + vector(t.value) + ' at ' + t.weight + '%')
  return parts.join(', ') + ' → ' + vector(row.output)
}
function boundary(position: number) {
  if (position === 1)
    return 'So far, the decoder has just “river” in one phrase and “savings” in the other. Reveal the next word in both.'
  if (position === 2)
    return '“bank” can use itself and the word before it. The last word is still hidden. What will change when you uncover it?'
  return '“nearby” can use all three words. Go back one word. At “bank”, “nearby” is still out of reach.'
}
export function explainMask(position: number) {
  if (position === 1)
    return 'At the first word only one position is available, so it gets 100%. Each result is just the first value.'
  if (position === 2)
    return 'At “bank” the two matches still tie. The same 50% shares still give [5, 2] and [1, 6]. The third position contributes nothing.'
  return 'At position 3 we supply a new illustrative mix. “nearby” gets 50% and each earlier word gets 25%. In the river row, ¼ × [8, 0] + ¼ × [2, 4] + ½ × [3, 4] gives [4, 3]. Replacing the first value with [0, 8] gives [2, 5]. Earlier positions keep their own results.'
}
export function insight(key: string, variant: string) {
  switch (key) {
    case 'embed':
      return [
        'One lookup, two contexts',
        'Both arrows lead from ID 17 to [2, 2]. The model has yet to combine “bank” with its neighbour. First it needs the word order.',
      ]
    case 'position':
      return [
        'What stays the same?',
        'Both copies of “bank” are second. Adding the same position signal still gives identical vectors.',
      ]
    case 'match':
      return [
        'Why half each?',
        'Both matches score 1 × 1 = 1. Softmax converts these scores to shares that add up to 100%. Equal matches mean 100% ÷ 2 = 50% each. The values can still differ.',
      ]
    case 'attend':
      return [
        'Follow both entries',
        'River gives [(8 + 2) ÷ 2, (0 + 4) ÷ 2] = [5, 2]. Savings gives [(0 + 2) ÷ 2, (8 + 4) ÷ 2] = [1, 6]. Only the clue changed.',
      ]
    case 'score':
      return [
        'Why the lead changes',
        'For “river bank”, 5 beats 2. For “savings bank”, 6 beats 1. The scoring rule stayed fixed. The clue changed the vector that reached it. No token has been selected yet.',
      ]
    default:
      return ['Word ' + variant + ' of 3', boundary(Number(variant))]
  }
}
function attention(key: 'attend' | 'mask', variant: string) {
  const [a, b] = rows(key, variant)
  const position = key === 'mask' ? Number(variant) : 2
  const masked = a.tokens.filter((t) => t.masked).length
  const visible = [a, b].map((row) => {
    const words = row.tokens.map((token) => token.word)
    return '“' + prefix(words, position).join(' ') + '”'
  })
  return {
    key,
    status: key === 'attend' ? 'Result' : 'Experiment',
    heading: key === 'attend' ? 'Mix in the clue' : 'What can this word see?',
    explanation:
      key === 'attend'
        ? 'Follow the two arrows into each green box. The head takes half of each value, entry by entry. “Bank” contributes the same [2, 4] in both phrases. The earlier word supplies [8, 0] or [0, 8], so the result changes.'
        : 'The locks mark later words. A causal mask blocks them so a position predicting the next token cannot read the answer in advance. Even with the whole prompt available, this decoder uses only the current and earlier positions.',
    transcript:
      key === 'attend'
        ? 'One illustrative head at position 2 for “bank”. ' +
          mix(a) +
          '. ' +
          mix(b) +
          '. The two results differ.'
        : 'Word ' +
          position +
          ' of 3. The decoder can use ' +
          visible.join(' and ') +
          '. ' +
          boundary(position),
    events: [a, b].map((row) => ({
      actor: row.clue,
      verb: 'mixes values for',
      target: row.selected.word,
      payload: mix(row),
    })),
    metrics: counts(a.tokens.length, position, masked),
  }
}
const matchExplanation =
  'Our model uses a Transformer decoder. It processes tokens in stages called layers. Inside a layer, an attention head mixes clues. The query from “bank” describes what it seeks. Each tile has a key for matching and a value to contribute. A stronger match gives that value a larger share.'
const matchStep = {
  key: 'match',
  status: 'Mechanism',
  heading: 'Which clues get a share?',
  explanation: matchExplanation,
  transcript:
    matchExplanation +
    ' In this toy head the query and both keys are fixed at 1. Each match is 1 × 1 = 1, so both positions receive 50%. The keys match equally well even though the values differ.',
  events: clues.map((clue) => ({
    actor: 'bank',
    verb: 'compares keys in',
    target: clue,
    payload: matches.join(', ') + ' → ' + shares.join('%, ') + '%',
  })),
  metrics: counts(2, 2),
}
// A deliberately tiny output layer. The two fixed rows read one entry each.
export const outputs = rows('attend', '2').map(({ clue, output }) => ({
  clue,
  output,
  scores: [
    { word: 'eroded', score: output[0] },
    { word: 'closed', score: output[1] },
  ],
}))
const scoring =
  'The model scores possible next tokens using the final contextual vector, the numbers describing the last token in its context. Here we skip the remaining layers and use the green box directly. Our toy rule gives the first entry to “eroded” and the second to “closed”.'
const scoreStep = {
  key: 'score',
  status: 'Result',
  heading: 'What could follow “bank”?',
  explanation: scoring,
  transcript:
    scoring +
    ' ' +
    outputs
      .map(
        ({ clue, output, scores }) =>
          clue +
          ' bank ' +
          vector(output) +
          ' → ' +
          scores.map((s) => s.word + ' ' + s.score).join(', ') +
          '.',
      )
      .join(' ') +
    ' The leading token changes. No token has been chosen.',
  events: outputs.map(({ clue, scores }) => ({
    actor: clue,
    verb: 'supplies scores at',
    target: 'bank',
    payload: scores.map((s) => s.word + ' ' + s.score).join(', '),
  })),
  metrics: counts(2, 2),
}
export const checkWords = ['the', 'bank', 'flooded']
const question = 'When the decoder was at “bank”, could it already use “flooded”?'
function check(position: number) {
  const words = prefix(checkWords, position)
  const explanation = [
    'Reveal one word at a time. Watch what is on screen when you reach the second word.',
    'Pause here. Which words can you see at “bank”? Keep them in mind as you reveal the last word.',
    question,
  ][position - 1]
  return {
    key: 'check',
    status: 'Quick check',
    heading: 'A new clue',
    explanation,
    transcript:
      'Word ' + position + ' of 3. So far you can read “' + words.join(' ') + '”. ' + explanation,
    events: words.map((word) => ({ actor: 'decoder', verb: 'reads', target: word, payload: word })),
    metrics: counts(checkWords.length, position),
  }
}
function variant(position: number) {
  const id = String(position)
  return {
    id,
    label: 'Position ' + position,
    steps: [
      ...first,
      matchStep,
      attention('attend', id),
      scoreStep,
      attention('mask', id),
      check(position),
    ],
  }
}
export const lesson = {
  id: 'L03',
  section: 'LLM',
  title: 'How context changes meaning',
  objective: 'Predict how a clue changes what comes after “bank” without changing its ID.',
  prerequisites: ['L02'],
  sources: ['ATT', 'LM'],
  scene: 'causal-attention',
  assumptions: [
    'This example uses a Transformer, a model built from layers that mix information across positions and transform it at each position. This toy vocabulary uses one token per word. IDs, two-number vectors and arrow weights are fictional. All vector entries are unitless. No number stands for a particular meaning.',
    'The starting vectors are [8, 0] for “river”, [0, 8] for “savings”, [2, 2] for “bank” and [3, 0] for “nearby”. Add [0, 0] at position 1, [0, 2] at position 2 and [0, 4] at position 3. For simplicity we use each sum directly as the value that the head combines. Real heads usually transform these values and learn how to score matches.',
    'Each percentage is a share of the total weight for one selected position. Multiply each value by its share and add component by component. For “river bank”, half of [8, 0] plus half of [2, 4] gives [5, 2]. The picture shows one head’s output, only part of a layer.',
  ],
  variants: positions.map(variant),
  check: {
    question,
    answers: [
      {
        label: 'Yes, if both are in the prompt',
        correct: false,
        feedback:
          'You can read the whole sentence now. Go back one word. At “bank”, the mask still covers “flooded”, even if the full sentence was supplied at once.',
      },
      {
        label: 'No, it can only use positions 1 and 2',
        correct: true,
        feedback:
          'At “bank”, the decoder could use only “the” and “bank”. It can use “flooded” at position 3 to predict the next word. That leaves position 2 unchanged.',
      },
      {
        label: 'Yes, if “flooded” has enough weight',
        correct: false,
        feedback:
          'A strong clue can matter when it is available. The mask excludes later positions before the head assigns its shares.',
      },
    ],
  },
  interview: {
    prompt:
      'A teammate says a large attention weight on “river” proves it caused an answer about water. You can only inspect the model’s inputs and outputs. How would you test the claim?',
    expected:
      'One map leaves out other heads, layers and the values being mixed. Hold the model, question and decoding settings fixed. Swap only “river” for “savings” in matched prompts asking what “bank” means. Count correct senses per prompt pair and inspect unchanged answers. If the model still says “water” for both, test other pairs and ambiguous inputs. With few examples, review each miss. At scale, track the error rate on labelled pairs and ask for clarification when the clue is missing. A change shows sensitivity to the input. It cannot isolate a particular head.',
  },
}
export const keys = lesson.variants[0].steps.map((s) => s.key)
export const guide = {
  query: 'position',
  goalSteps: ['embed', 'attend', 'score', 'mask'],
  revisit: 'mask',
  retry: 'Try the mask again',
  bridge:
    'A score tells you which continuation leads. How could a lower-scoring token still be chosen?',
  score: 'Explains why one map is insufficient and measures a controlled input change.',
  notes: {
    title: 'What happens after one head?',
    paragraphs: [
      'The first word suggests a river’s edge or a financial institution. A decoder builds a representation, a vector describing a token in context. Each layer combines information across positions through attention and also transforms each position separately. Repeating this process lets the model use richer context.',
      'An attention head compares a query at the selected position with keys at allowed positions. Those matches determine how much of each value it mixes in. Other heads can make different comparisons. The arrows here show information flowing into the result.',
      'A map app that gets just “bank” could show both kinds of places or ask a question first. Compare wrong destinations per search with the extra turns a clarification costs.',
      'This decoder uses full causal attention. Its visible prefix runs from the first token through the current one. Other architectures can use narrower windows or read in both directions. Models can also encode position in other ways.',
    ],
    references: [
      'Vaswani et al. · Attention Is All You Need, section 3',
      'Google · Transformers and self-attention',
    ],
  },
}

export const introductions: Record<string, string> = {
  embed: 'A token ID selects a row of learned numbers. Compare the two lookups.',
  position: 'Follow the numbered circles. What changes when you add position 2?',
  match: 'Compare the query from “bank” with both keys. A match sets a share of the mix.',
  attend: 'Keep both shares at 50%. Swap the first word and follow the arrows.',
  score: 'Read the two scores below each green box. Which continuation leads?',
  mask: 'Move one word at a time. A locked tile cannot contribute to this position.',
  check: 'Try a new sentence. Pause at word two before you reveal the last word.',
}

export const readings = {
  predict: {
    title: 'What exactly am I comparing?',
    paragraphs: [
      'Think of two rows in a search log. A reader sees the whole phrase at once. The model builds its result in stages.',
      'Make a prediction about the first lookup only. You will get a separate chance to compare the results after the words interact.',
    ],
  },
  embed: {
    title: 'Can an ID tell us the meaning?',
    paragraphs: [
      'Imagine renumbering row 17 as row 31 and updating the tokenizer to match. Both lookups would still return [2, 2]. The label changed, but the model received the same numbers.',
      'The table is learned during training. Neither 2 stands for a dictionary definition. We use tiny vectors so you can follow the calculation.',
    ],
  },
  position: {
    title: 'What if “bank” came first?',
    paragraphs: [
      'Move “bank” to the first tile. Its ID still selects [2, 2]. Adding [0, 0] leaves [2, 2]. At the second tile [2, 2] + [0, 2] gives [2, 4].',
      'A model needs order to distinguish “dog bites man” from “man bites dog”. Adding a position signal is one way to provide order. Other models change how positions affect the matches.',
    ],
  },
  match: {
    title: 'What are queries, keys and values?',
    paragraphs: [
      'Think of a search request. The query describes what the current position seeks. A key describes a candidate for matching. Its value carries the information to use. Several candidates can contribute at once.',
      'Here we supply a query and keys of 1 to isolate the effect of the values. Softmax first turns each score into a positive amount. Dividing by the total gives two equal shares. A tie is possible even when the words differ.',
      'A real head learns how to produce these lists of numbers. A common match calculation multiplies corresponding entries, adds the products and rescales the sum. This is a scaled dot product. Softmax turns those scores into shares, also called attention weights. They can change with the request while trained weights stay fixed.',
    ],
  },
  attend: {
    title: 'What if the clue got less weight?',
    paragraphs: [
      'Keep the river value [8, 0] and the bank value [2, 4]. Suppose the first arrow carried 25% and the second 75%. The first entry would be 0.25 × 8 + 0.75 × 2 = 3.5. The second would be 0.25 × 0 + 0.75 × 4 = 3.',
      'At 0% for the clue, both rows would give [2, 4]. Here the attention share controls the contribution to one head. A large share by itself cannot explain a complete model answer.',
    ],
  },
  score: {
    title: 'Does a real model read one entry per word?',
    paragraphs: [
      'We chose two possible continuations and a shortcut so you can follow the effect of replacing one clue. The two entries have no universal meaning.',
      'In a Transformer, several heads can gather information. A layer also processes each position separately. Further layers repeat the work. A final mapping combines numbers from the last position into a score for each vocabulary entry.',
      'A score of 5 is neither a percentage nor evidence that a river actually flooded. Choosing a token requires another rule.',
    ],
  },
  mask: {
    title: 'Why keep earlier calculations?',
    paragraphs: [
      'The mask restricts which positions can contribute. A server can process the whole supplied prompt in parallel while respecting that restriction. Generating new tokens still takes repeated decisions.',
      'Select a position and show vectors. Move forward, then back. Adding later words cannot change the earlier inputs to this causal head. The server can therefore keep the earlier keys and values for reuse.',
    ],
  },
  check: {
    title: 'How do I read a position?',
    paragraphs: [
      'Track the numbered circle for the word in question. Compare the moment it was selected with the moment you reached the end. Which position does the question ask about?',
    ],
  },
}
