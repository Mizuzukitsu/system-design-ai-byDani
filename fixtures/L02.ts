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

export const checkInput = 'reading reading reading'
const checkQuestion =
  'How many tokens does tokenizer A need for “' + checkInput + '”? Explain where both spaces go.'
function counts(tokens?: number, text = input) {
  return [
    { name: 'Characters', value: text.length, unit: 'characters' },
    { name: 'Words', value: text.split(' ').length, unit: 'words' },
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
      'Follow the brackets from left to right. A takes the longest match in its vocabulary, the list of available pieces. It finds “read” and “ing”. The space plus the second “reading” matches a single entry.',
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
      'The tokenizer decodes the three IDs by looking up and joining their pieces in order. ID 9 already includes the space. Adding a space between every pair would split the first word.',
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
  explanation: checkQuestion,
  transcript:
    checkQuestion +
    ' A uses the longest match. Its entries are “ing”, “space + reading” and “read”.',
  events: [event('input', 'reviews', 'tokenizer', checkInput)],
  metrics: counts(undefined, checkInput),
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
            ? 'Both tokenizers take the longest match. B adds “reading” without a space. At the first letter, will it take “read” or “reading”? Predict the new count, then switch to B.'
            : '“reading” is a longer match than “read”, so B uses ID 12 for the whole first word. ID 9 still includes the space. The input still has ' +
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
    question: checkQuestion,
    answers: [
      {
        label: '3 tokens',
        correct: false,
        feedback:
          'That counts whole words. A has no entry for “reading” without a leading space. Start again at the first letter.',
      },
      {
        label: '6 tokens',
        correct: false,
        feedback:
          'Two pieces per word misses the two longer matches beginning with a space. Try each boundary from left to right.',
      },
      {
        label: '4 tokens',
        correct: true,
        feedback:
          '“read” and “ing” start the sequence. Each space belongs to the “ reading” token after it. That gives 2 + 1 + 1 = 4 tokens, with IDs [4, 7, 9, 9].',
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
  bridge:
    'An ID selects the same starting numbers each time. How can the words around it change the result?',
  score: 'Explains how to count formatted samples for each model and compare usage.',
  notes: {
    title: 'How does the model use a token ID?',
    paragraphs: [
      'The tokenizer supplies IDs. The model stores learned numbers in a table. The model uses each ID to look up a list of learned numbers for that token. An ID only makes sense with the matching vocabulary.',
      'A tokenizer can group part of a word, a space with a word, or even individual bytes. Some tokenizers also change the text before splitting it. This example keeps every character, so decoding the full sequence returns exactly what you typed.',
    ],
    references: ['Hugging Face · Tokenization algorithms', 'Hugging Face · Chat templates'],
  },
}

export const introductions: Record<string, string> = {
  split: 'Follow each bracket down. The blank before the second word belongs to a token.',
  ids: 'Read the labels in order. Each ID identifies one vocabulary entry.',
  decode: 'Follow the IDs back to text. Keep every space that belongs to a token.',
  compare: 'The text stays fixed. Only the list of available pieces changes.',
  check: 'Three copies this time. Use the longest matching entry in vocabulary A.',
}

export const readings = {
  predict: {
    title: 'How should I read the tape?',
    paragraphs: [
      'Each box is one character. Count seven letters, one space and seven more letters. That gives 15 characters and two words.',
      'The empty-looking box has a small mark so you can follow it during the split. What else do you need to count tokens?',
    ],
  },
  split: {
    title: 'Why does the first word split?',
    paragraphs: [
      'A has no entry for the whole word at the start. At character 1, “read” matches. At character 5, “ing” matches. Character 8 is a blank, so the entry that begins with a blank can now match.',
      'That gives 2 tokens for the first word plus 1 for the space and second word. Other tokenizers can use different rules or work with bytes.',
    ],
  },
  ids: {
    title: 'Does a bigger ID mean a better match?',
    paragraphs: [
      'Read the numbers like row IDs in a table. ID 9 names “ reading”. ID 4 names “read”. Their difference, 5, says nothing about meaning or importance.',
      'A model expects its own vocabulary. Sending IDs from a different tokenizer could select entirely different rows.',
    ],
  },
  decode: {
    title: 'Why join the entire sequence?',
    paragraphs: [
      'Here “read” + “ing” builds a single word. Inserting a blank between the two pieces gives “read ing”. The next entry already carries its own blank.',
      'Some tokenizers normalize text first, for example by changing case. Decoding can then restore the normalized text without recovering every original character.',
    ],
  },
  compare: {
    title: 'How would I estimate a support ticket?',
    paragraphs: [
      'Both runs process 15 characters. A uses three tokens. B combines the first two pieces into one and keeps the last piece, saving one token.',
      'In a real chat, the template adds markers for roles such as user and assistant. Format the entire request, then count with the matching tokenizer. Compare with service usage for tickets in each language.',
    ],
  },
  check: {
    title: 'How do I use this vocabulary?',
    paragraphs: [
      'Begin at the first unconsumed character. Find the longest entry that starts there, then move past it. Count the matches you made. The space symbol represents one actual blank.',
    ],
  },
}
