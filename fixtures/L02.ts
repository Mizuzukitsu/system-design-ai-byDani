// A small reversible vocabulary for this ASCII example only. Match the longest entry first.
export const input = 'reading reading'
const vocabularyA = [
  { id: 4, text: 'read' },
  { id: 7, text: 'ing' },
  { id: 9, text: ' reading' },
]
const vocabularies = {
  a: vocabularyA,
  b: [...vocabularyA, { id: 12, text: 'reading' }],
}
type Vocabulary = keyof typeof vocabularies
export function encode(text: string, key: Vocabulary) {
  const entries = [...vocabularies[key]].sort((a, b) => b.text.length - a.text.length)
  const tokens = []
  let start = 0
  while (start < text.length) {
    const match = entries.find((entry) => text.startsWith(entry.text, start))
    if (!match) throw Error('Outside the teaching vocabulary at character ' + (start + 1))
    const end = start + match.text.length
    tokens.push({ ...match, start, end })
    start = end
  }
  return tokens
}
export function decode(ids: number[], key: Vocabulary) {
  return ids
    .map((id) => {
      const entry = vocabularies[key].find((item) => item.id === id)
      if (!entry) throw Error('Unknown teaching ID ' + id)
      return entry.text
    })
    .join('')
}

function trace(key: Vocabulary) {
  const tokens = encode(input, key)
  const ids = tokens.map((t) => t.id)
  return {
    tokens,
    sequence: '[' + ids.join(', ') + ']',
    decoded: decode(ids, key),
    count: tokens.length,
  }
}
export const examples = { a: trace('a'), b: trace('b') }
export type Token = ReturnType<typeof encode>[number]
export function range(t: Token) {
  return 'Characters ' + (t.start + 1) + '–' + t.end
}
export function spoken(t: Token) {
  return t.text.startsWith(' ') ? 'space + ' + t.text.trimStart() : t.text
}

export const labels = ['Predict', 'Split', 'Map IDs', 'Decode', 'Compare', 'Check']
export const goals = [
  'Find the space inside a token.',
  'Decode a sequence of IDs.',
  'Explain why token counts vary by model.',
]
export const prediction = {
  question: 'Will both copies of “reading” use the same number of tokens?',
  choices: [
    {
      label: 'Yes, the spelling matches',
      feedback: 'The letters match. Look just before the second word. Where will the space go?',
    },
    {
      label: 'No, the space could matter',
      feedback: 'Good prediction. See which letters the tokenizer groups with the space.',
    },
  ],
}

function counts(tokens?: number) {
  return [
    { name: 'Characters', value: input.length, unit: 'characters' },
    { name: 'Words', value: input.split(' ').length, unit: 'words' },
    ...(tokens === undefined ? [] : [{ name: 'Tokens', value: tokens, unit: 'tokens' }]),
  ]
}
type Actor = 'input' | 'tokenizer' | 'tokens' | 'ids' | 'output'
function event(actor: Actor, verb: string, target: Actor, payload: string) {
  return { actor, verb, target, payload }
}
const a = examples.a
const spans = (example: typeof a) =>
  example.tokens.map((t) => range(t) + ' = ' + spoken(t)).join('. ') + '.'
const mappings = (example: typeof a) =>
  example.tokens.map((t) => spoken(t) + ' → ' + t.id).join(', ') + '.'
const first = [
  {
    key: 'predict',
    status: 'Prediction',
    heading: 'One word, twice',
    explanation:
      'Send “reading reading” to a language model. A tokenizer splits the message into pieces called tokens. Each piece takes up room in the model’s input.',
    transcript:
      'The input is “' +
      input +
      '”. A single space separates the two words. Predict how tokenizer A will split them.',
    events: [event('input', 'previews', 'tokenizer', input)],
    metrics: counts(),
  },
  {
    key: 'split',
    status: 'Mechanism',
    heading: 'Where did the space go?',
    explanation:
      'Tokenizer A looks for matches in its vocabulary, a list of pieces it can use. It finds “read”, then “ing”. The space and the next “reading” match a single entry.',
    transcript: 'Tokenizer A splits “' + input + '” into ' + a.count + ' tokens. ' + spans(a),
    events: a.tokens.map((t) => event('input', 'splits into', 'tokens', t.text)),
    metrics: counts(a.count),
  },
  {
    key: 'ids',
    status: 'Mechanism',
    heading: 'Look up each piece',
    explanation:
      'Each token has a numeric identifier, or ID. The tokenizer looks up the pieces from left to right. The model receives ' +
      a.sequence +
      ' in that order.',
    transcript:
      'Tokenizer A looks up these teaching IDs. ' +
      mappings(a) +
      ' The model receives ' +
      a.sequence +
      '.',
    events: a.tokens.map((t) => event('tokens', 'maps to', 'ids', String(t.id))),
    metrics: counts(a.count),
  },
  {
    key: 'decode',
    status: 'Result',
    heading: 'Get the text back',
    explanation:
      'The decoder looks up all three IDs and joins the pieces in order. ID 9 already includes the space. Adding a space between every pair would split the first word.',
    transcript:
      'Decode ' +
      a.sequence +
      ' using vocabulary A. Join read, ing and space + reading. The result “' +
      a.decoded +
      '” matches the input.',
    events: [event('ids', 'decodes', 'output', a.decoded)],
    metrics: counts(a.count),
  },
]
const check = {
  key: 'check',
  status: 'Quick check',
  heading: 'Back to tokenizer A',
  explanation:
    'Use the original vocabulary for the two copies of “reading”. Count only the text shown.',
  transcript:
    'The input is “' +
    input +
    '”. Use tokenizer A again. Count the tokens before revealing the reasoning.',
  events: [event('input', 'reviews', 'tokenizer', input)],
  metrics: counts(),
}
function variant(id: Vocabulary) {
  const example = examples[id]
  const label = 'Tokenizer ' + id.toUpperCase()
  return {
    id,
    label,
    steps: [
      ...first,
      {
        key: 'compare',
        status: 'Experiment',
        heading: 'Switch the tokenizer',
        explanation:
          id === 'a'
            ? 'Model B uses a tokenizer with one extra entry, “reading” without a space. Predict the new count, then switch to B.'
            : 'Tokenizer B matches the whole first word to ID 12. ID 9 still includes the space. The input still has ' +
              input.length +
              ' characters.',
        transcript:
          label +
          ' encodes “' +
          input +
          '”. ' +
          spans(example) +
          ' ' +
          mappings(example) +
          ' The model gets ' +
          example.sequence +
          '. ' +
          (id === 'a'
            ? 'B adds an entry for reading without a space.'
            : 'The count falls from ' + a.count + ' to ' + example.count + ' tokens.'),
        events: example.tokens.map((t) => event('tokens', 'maps to', 'ids', String(t.id))),
        metrics: counts(example.count),
      },
      check,
    ],
  }
}

export const lesson = {
  id: 'L02',
  section: 'LLM',
  title: 'Words, tokens and IDs',
  objective: 'Trace a message from text to numbers and back, then try another tokenizer.',
  prerequisites: ['L01'],
  sources: ['TOK', 'CHAT'],
  scene: 'token-strips',
  assumptions: [
    'A and B are fictional tokenizers. Both take the longest matching entry at each position. Real tokenizers can use other rules, including rules that work on bytes.',
    'These teaching IDs belong to this example. We count the letters and one space from left to right, starting at character 1. The space marker stands for a single blank.',
    'Only the message text counts here. A chat template can add tokens to mark the speaker or the end of a message. Use the tokenizer and template for the model you deploy.',
  ],
  variants: [variant('a'), variant('b')],
  check: {
    question: 'How many tokens does “reading reading” use with tokenizer A?',
    answers: [
      {
        label: '2 tokens',
        correct: false,
        feedback:
          'That counts words. Tokenizer B can match the first word in one piece. A needs “read” and “ing”.',
      },
      {
        label: '3 tokens',
        correct: true,
        feedback:
          'Three tokens. “read” and “ing” form the first word. ID 9 covers the space and the second word. A real request also depends on the model’s tokenizer and chat format.',
      },
      {
        label: '4 tokens',
        correct: false,
        feedback:
          'Splitting each word in two would give four. The space lets A match the whole second word in a single token.',
      },
    ],
  },
  interview: {
    prompt:
      'A support app adds new languages and code snippets. How would you estimate input tokens per request before switching models?',
    expected:
      'Sample requests by language and content type. Format the same sample for each model and count with its tokenizer. Compare input tokens per request with usage reported by the model service. A single average can hide long code messages that exceed the input budget. Check how often that happens in each group. If local counts fall short, check the chat template and reserve extra room until the estimates agree. For a stable mix, periodic samples may be enough. For a tight limit, count each formatted request before sending it.',
  },
}
export const keys = lesson.variants[0].steps.map((s) => s.key)

export const guide = {
  query: 'tokenizer',
  goalSteps: ['split', 'decode', 'compare'],
  revisit: 'split',
  retry: 'Revisit the split',
  bridge: 'Next in L03, see how the words around a token help the model interpret it.',
  score: 'Explains how to count formatted samples for each model and compare usage.',
  notes: {
    title: 'How does the model use a token ID?',
    paragraphs: [
      'In L01, the model used learned numbers called weights. Here the tokenizer supplies the input. The model uses each ID to look up a list of learned numbers for that token. An ID only makes sense with the matching vocabulary.',
      'A tokenizer can group part of a word, a space with a word, or even individual bytes. Some tokenizers also change the text before splitting it. This example keeps every character, so decoding the full sequence returns exactly what you typed.',
    ],
    references: ['Hugging Face · Tokenization algorithms', 'Hugging Face · Chat templates'],
  },
}
