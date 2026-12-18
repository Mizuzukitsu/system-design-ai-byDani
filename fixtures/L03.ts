// One toy decoder head. The lookup, position offsets and percentages are teaching inputs.
type Vector = [number, number]
const vocabulary = {
  river: { id: 11, embedding: [8, 0] },
  loan: { id: 12, embedding: [0, 8] },
  bank: { id: 17, embedding: [2, 2] },
  nearby: { id: 21, embedding: [3, 0] },
} satisfies Record<string, { id: number; embedding: Vector }>
type Word = keyof typeof vocabulary
export const clues = ['river', 'loan'] as const
const offsets: Vector[] = [
  [0, 0],
  [0, 2],
  [0, 4],
]
const percentages = [[100], [50, 50], [25, 25, 50]]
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
export const positions = percentages.map((_, i) => i + 1)
export function rows(key: string, variant: string) {
  const experiment = key === 'mask'
  return clues.map((clue) => trace(clue, experiment ? Number(variant) : 2, experiment))
}

export const labels = ['Predict', 'Look up', 'Position', 'Attend', 'Mask', 'Check']
export const goals = [
  'Look up a token’s starting vector.',
  'Explain how context changes it.',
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
const phrases = '“river bank” and “loan bank”'
const first = [
  {
    key: 'predict',
    status: 'Prediction',
    heading: 'Which bank?',
    explanation:
      'Read “river bank” and “loan bank”. Does “bank” mean the same thing in both? In this example, each word is one token.',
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
      'Our toy tokenizer assigns “bank” ID ' +
      id +
      ' in both phrases. The model uses that ID to look up an embedding, a vector (a list of learned numbers).',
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
      'A decoder is the part of a model that generates text. It needs a way to tell word order. Our example adds a pair of numbers to each embedding based on its place in the phrase.',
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
    return 'So far, the decoder has just “river” in one phrase and “loan” in the other. Reveal the next word in both.'
  if (position === 2)
    return '“bank” can use itself and the word before it. The last word is still hidden. What will change when you uncover it?'
  return '“nearby” can use all three words. Go back one word. At “bank”, “nearby” is still out of reach.'
}
export function insight(key: string, variant: string) {
  switch (key) {
    case 'embed':
      return [
        'Same starting point',
        'You might picture a river’s edge or a lender. So far the model has only looked up “bank”. Where does the clue come in?',
      ]
    case 'position':
      return [
        'What stays the same?',
        'Both copies of “bank” are second. Adding the same position signal still gives identical vectors.',
      ]
    case 'attend':
      return [
        'Try the arithmetic',
        'Average each pair of entries. For “river bank”, the first entry is (8 + 2) ÷ 2 = 5. For “loan bank”, it is (0 + 2) ÷ 2 = 1.',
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
        ? 'An attention head mixes vectors from different positions. Here it gives equal weight to “bank” and its clue. Swap “river” for “loan” and the result for “bank” changes. Each layer also transforms each position separately. Later layers repeat both operations.'
        : 'Imagine covering the words to the right of the one you’re reading. A causal mask does that for the decoder. Each word can use itself and the words to its left, even when the whole sentence is in the prompt.',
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
    steps: [...first, attention('attend', id), attention('mask', id), check(position)],
  }
}
export const lesson = {
  id: 'L03',
  section: 'LLM',
  title: 'How context changes meaning',
  objective: 'Follow “bank” from a token ID to two different results as the first word changes.',
  prerequisites: ['L02'],
  sources: ['ATT', 'LM'],
  scene: 'causal-attention',
  assumptions: [
    'This toy vocabulary uses one token per word. IDs, two-number vectors and arrow weights are fictional. All vector entries are unitless. No number stands for a particular meaning.',
    'The starting vectors are [8, 0] for “river”, [0, 8] for “loan”, [2, 2] for “bank” and [3, 0] for “nearby”. Add [0, 0] at position 1, [0, 2] at position 2 and [0, 4] at position 3. For simplicity we use each sum directly as the value that the head combines. Real heads usually transform these values and learn how to score matches.',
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
      'One map leaves out other heads, layers and the values being mixed. Hold the model, question and decoding settings fixed. Swap only “river” for “loan” in matched prompts asking what “bank” means. Count correct senses per prompt pair and inspect unchanged answers. If the model still says “water” for both, test other pairs and ambiguous inputs. With few examples, review each miss. At scale, track the error rate on labelled pairs and ask for clarification when the clue is missing. A change shows sensitivity to the input. It cannot isolate a particular head.',
  },
}
export const keys = lesson.variants[0].steps.map((s) => s.key)
export const guide = {
  query: 'position',
  goalSteps: ['embed', 'attend', 'mask'],
  revisit: 'mask',
  retry: 'Try the mask again',
  bridge: 'In L04, the decoder uses its final representation to score possible next tokens.',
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
