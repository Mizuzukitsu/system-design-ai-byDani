import { recoveryStep, runs, type Recovery } from './disconnect.ts'

// Fixed choices for a causal model. The first two text tokens include their leading spaces.
export const prompt = 'What time?'
export const pieces = [' At', ' noon', '.']
export const endToken = 'END'
export const actors = ['prompt', 'model', 'prefix', 'server', 'app', 'check']
export const labels = [
  'Predict',
  'Token 1',
  'Token 2',
  'Stream',
  'Token 3',
  'Finish',
  'Recover',
  'Check',
]
export const goals = [
  'Build the next model input.',
  'Compare tokens and messages.',
  'Check an interrupted reply.',
]
export const prediction = {
  question: 'Once “At” is chosen, where does the rest of the reply come from?',
  choices: [
    {
      label: 'The model predicts again',
      feedback: 'Yes. Watch what the model gets to read when it makes its second prediction.',
    },
    {
      label: 'The app reveals a sentence it already has',
      feedback:
        'A typing effect can look like that. Here the app starts with no sentence. Follow the first token back into the model’s input.',
    },
  ],
}

const question = 'Do two stream messages imply two generated tokens?'
export const endings = [
  { id: 'end', label: 'End token' },
  { id: 'limit', label: 'Limit to 2' },
  { id: 'drop', label: 'Disconnect' },
] as const
type Ending = (typeof endings)[number]['id']
type Event = { actor: string; verb: string; target: string; payload: string }
export type Frame = {
  tokens: string[]
  messages: string[]
  outcome: 'pending' | 'complete' | 'limit' | 'unknown' | 'cancelled'
  recovery?: Recovery
}
function metrics(frame: Frame) {
  return [
    { name: 'Text tokens', value: frame.tokens.length, unit: 'generated text tokens' },
    { name: 'Text events', value: frame.messages.length, unit: 'delivered text messages' },
  ]
}
const empty: Frame = { tokens: [], messages: [], outcome: 'pending' }
const firstSpace =
  'In this example, the first reply token contains a space followed by “At”. The space separates “At” from the question mark.'
const predict = {
  key: 'predict',
  status: 'Prediction',
  heading: 'Who finishes the reply?',
  explanation:
    'You’ve picked the café. The prompt “What time?” gives no meeting time. We’ll use an invented reply to follow generation. ' +
    firstSpace,
  transcript:
    'Your prompt is “' +
    prompt +
    '”. It supplies no meeting time. The reply is invented. ' +
    firstSpace +
    ' ' +
    prediction.question,
  events: [{ actor: 'prompt', verb: 'asks', target: 'model', payload: prompt }],
  frame: empty,
  metrics: [{ name: 'Questions', value: 1, unit: 'prompts' }],
}
const check = {
  key: 'check',
  status: 'Quick check',
  heading: 'Count the tokens',
  explanation: question,
  transcript:
    'A new request has two messages in its stream log. Their contents are hidden. ' + question,
  events: [{ actor: 'app', verb: 'shows a new log', target: 'check', payload: question }],
  frame: empty,
  metrics: [{ name: 'Messages', value: 2, unit: 'stream messages' }],
}

const firstPair = pieces.slice(0, 2).join('')
const messages = [firstPair, pieces[2]]
const copy = {
  first: {
    heading: 'Where does the space go?',
    explanation:
      'Read across row 1. The model scores possible next tokens. The decoding rule picks one ID for a space plus “At”. The server appends it to the input. Row 2 now starts with “What time? At”.',
  },
  second: {
    heading: 'Read the longer input',
    explanation:
      'The model now sees the question and “At”. It scores the next choices again. This time the decoding rule picks “noon”. The server holds both pieces while the app waits.',
  },
  third: {
    heading: 'Is the full stop enough?',
    explanation:
      'With “At noon” in the prefix, the model predicts a full stop. The server sends it in a second text event. The app can display the sentence, but it still needs to know how generation ended.',
  },
}
function predictToken(key: keyof typeof copy, position: number) {
  const tokens = pieces.slice(0, position)
  const input = prompt + tokens.slice(0, -1).join('')
  const choice = tokens[position - 1]
  const frame: Frame = { tokens, messages: key === 'third' ? messages : [], outcome: 'pending' }
  const events: Event[] = [
    { actor: 'prefix', verb: 'supplies input to', target: 'model', payload: input },
    { actor: 'model', verb: 'returns the chosen token to', target: 'server', payload: choice },
    { actor: 'server', verb: 'appends the token to', target: 'prefix', payload: choice },
  ]
  if (key === 'third')
    events.push({ actor: 'server', verb: 'sends text to', target: 'app', payload: choice })
  return {
    key,
    status: 'Mechanism',
    ...copy[key],
    transcript:
      (key === 'first' ? firstSpace + ' ' : '') +
      'Prediction ' +
      position +
      ' uses “' +
      input +
      '” and selects “' +
      choice +
      '”. The prefix becomes “' +
      input +
      choice +
      '”. ' +
      (key === 'third'
        ? 'Text event 2 carries the full stop. The app shows “At noon.” and awaits a final status.'
        : 'The server holds “' + tokens.join('') + '”. The app has received no text.'),
    events,
    frame,
    metrics: key === 'third' ? metrics(frame) : metrics(frame).slice(0, 1),
  }
}
const first = predictToken('first', 1)
const second = predictToken('second', 2)
const sent = { ...second.frame, messages: [firstPair] }
const stream = {
  key: 'stream',
  status: 'Mechanism',
  heading: 'Two tokens travel together',
  explanation:
    'Streaming lets the server send parts of a reply as it grows. Each message is an event. The first text event carries both tokens. The app removes the initial space for display, so you see “At noon”.',
  transcript:
    'The server groups “ At” and “ noon” in text event 1. The app hides the leading space and shows “At noon”. The model input stays “' +
    prompt +
    firstPair +
    '”. No new prediction occurred.',
  events: [{ actor: 'server', verb: 'sends text to', target: 'app', payload: firstPair }],
  frame: sent,
  metrics: metrics(sent),
}
const third = predictToken('third', 3)
const blocked = {
  key: 'third',
  status: 'Constraint',
  heading: 'No third prediction',
  explanation:
    'The server checks the two-token limit. Both slots went to “At” and “noon”. There’s no room for punctuation or an end token. The app still needs a final status.',
  transcript:
    'The server blocks prediction 3 at the two-token limit. The prefix stays “' +
    prompt +
    firstPair +
    '”. The app still shows “At noon”.',
  events: [{ actor: 'server', verb: 'stops', target: 'model', payload: '2-token limit' }],
  frame: sent,
  metrics: metrics(sent),
}

const outcomes = {
  end: {
    heading: 'How does the app know?',
    explanation:
      'Row 4 selects an end-of-sequence (EOS) token, shown as END. The server stops and sends a completion event to the app. Only the first three tokens add text to the reply.',
    transcript:
      'With “' +
      prompt +
      pieces.join('') +
      '” as input, the fourth prediction is the end-of-sequence token (END). The server confirms completion. The app keeps “At noon.”',
    events: [
      { actor: 'model', verb: 'signals an end to', target: 'server', payload: endToken },
      { actor: 'server', verb: 'confirms completion to', target: 'app', payload: 'Complete' },
    ],
    frame: { ...third.frame, outcome: 'complete' },
  },
  limit: {
    heading: 'The server hit the limit',
    explanation:
      'The server reports that it used the two allowed tokens. The app shows “At noon” and flags the reply as cut short. There’s one text event instead of two.',
    transcript:
      'The server sends a length warning. The app has “At noon” from one text event, with no full stop or end token. The reply is incomplete.',
    events: [
      {
        actor: 'server',
        verb: 'reports a length stop to',
        target: 'app',
        payload: 'Limit reached',
      },
    ],
    frame: { ...sent, outcome: 'limit' },
  },
  drop: {
    heading: 'Did the reply finish?',
    explanation:
      'The app received “At noon.” Then the connection broke before the server could confirm the reply was complete. The text stays on screen. The app can’t tell whether more was coming.',
    transcript:
      'The app receives both text events and displays “At noon.” It waits for the final status. The connection breaks after the full stop. No final status arrives. The text stays visible. Completion is unknown.',
    events: [
      { actor: 'app', verb: 'loses connection to', target: 'server', payload: 'No final status' },
    ],
    frame: { ...third.frame, outcome: 'unknown' },
  },
} satisfies Record<
  Ending,
  { heading: string; explanation: string; transcript: string; events: Event[]; frame: Frame }
>

export function insight(key: string, { outcome, recovery }: Frame) {
  if (recovery) {
    const run = runs[recovery]
    return [
      run.lookups === 0
        ? 'How can the app check?'
        : recovery === 'saved'
          ? 'No lookup available?'
          : 'What changed?',
      run.takeaway,
    ]
  }
  switch (key) {
    case 'first':
      return [
        'The next input',
        'The prompt and reply so far form the prefix. The model uses that prefix for its next prediction. The tokenizer turns the chosen ID back into text for display.',
      ]
    case 'second':
      return [
        'Repeat the same rule',
        'Choose one token, add it to the prefix and predict again. This is called autoregressive generation.',
      ]
    case 'stream':
      return [
        'Send now or wait?',
        'Sending each piece right away can show text sooner. Grouping pieces saves messages. Here the reader waits until “noon” is ready.',
      ]
    case 'third':
      return [
        'What counts as finished?',
        'A sentence can look complete even if the server still has more to send. Look for its final status.',
      ]
    default:
      if (outcome === 'limit')
        return [
          'What changed?',
          'Three text tokens became two. Switch to End token to restore the original run, or choose Disconnect to lose the final status.',
        ]
      if (outcome === 'unknown')
        return [
          'What happened on the server?',
          'It could have finished, kept writing or cancelled the request. Go to Recover to compare all three and try checking the original request.',
        ]
      return [
        'Try another ending',
        'Choose Disconnect to break the connection after the full stop. Watch what happens to the text and the final status. Then try a two-token limit.',
      ]
  }
}

// A change in the recovery experiment must leave the learner’s Finish selection intact.
export function variantId(ending: string, recovery: Recovery) {
  return recovery === 'finished' ? ending : ending + '_' + recovery
}
const recoveries = (Object.keys(runs) as Recovery[]).map((recovery) => {
  const outcome = (
    {
      Unknown: 'unknown',
      Complete: 'complete',
      'In progress': 'pending',
      Cancelled: 'cancelled',
    } as const
  )[runs[recovery].app]
  const frame = { ...third.frame, outcome, recovery } satisfies Frame
  return { ...recoveryStep(recovery), frame }
})

export const lesson = {
  id: 'L05',
  section: 'LLM',
  title: 'From tokens to a reply',
  objective: 'Follow a reply from the first prediction to the last message.',
  prerequisites: ['L04'],
  sources: ['GEN', 'STREAM'],
  scene: 'reply-stream',
  assumptions: [
    'This toy model uses three text tokens, “ At”, “ noon” and “.”. Each space belongs to the word that follows it. The app hides the first space when it displays the reply. Other tokenizers can split the same text differently. The blue prompt tile can contain more than one token.',
    'The original run has room for eight new tokens. It uses three text tokens and one end token. The shorter run allows only two new tokens. Neither limit includes the prompt.',
    'The counters cover generated text tokens and delivered text events only. We show the special end token and final status separately. In the interrupted run we show only the predictions observed before the connection dropped.',
    'Recover compares three possible histories of the same dropped stream. The simulation allows room for another sentence. It saves the status and completed reply under request ID R7. Each lookup checks R7 over a new connection. A retry creates a separate request, R8.',
  ],
  variants: recoveries.flatMap((recover) =>
    endings.map(({ id, label }) => {
      const result = outcomes[id]
      const finish = {
        key: 'finish',
        status: id === 'end' ? 'Result' : 'Experiment',
        ...result,
        metrics: metrics(result.frame),
      }
      return {
        id: variantId(id, recover.frame.recovery),
        label,
        steps: [
          predict,
          first,
          second,
          stream,
          id === 'limit' ? blocked : third,
          finish,
          recover,
          check,
        ],
      }
    }),
  ),
  check: {
    question,
    answers: [
      {
        label: 'Yes, one token per message',
        correct: false,
        feedback:
          'A typing effect can make it look that way. In the café example, “At” and “noon” arrived together in one message.',
      },
      {
        label: 'No, the last message always carries just a status',
        correct: false,
        feedback:
          'A server can send a separate status, but a broken connection can leave you with text alone. The count tells you nothing about the last message’s contents.',
      },
      {
        label: 'No, message count alone can’t tell us',
        correct: true,
        feedback:
          'A stream can group or split text and carry metadata. Use the matching tokenizer to count visible text or the provider’s usage report for generated tokens.',
      },
    ],
  },
  interview: {
    prompt:
      'A meeting assistant streams a structured result. The connection drops just after the closing brace. Can the app treat the result as complete? How would you recover?',
    expected:
      'Keep the result provisional. Even valid JSON can arrive before a failure. Require an explicit success event or look up the final status and result by request ID. Validate the confirmed result before using it. If lookup is unavailable, show an interrupted state. Track the fraction of streams missing a final status and the time to recover. If recovery is slow and partial previews add little value, wait for a confirmed result before displaying it.',
  },
}
export const keys = lesson.variants[0].steps.map((s) => s.key)
export const guide = {
  query: 'ending',
  goalSteps: ['second', 'stream', 'recover'],
  revisit: 'stream',
  retry: 'Replay the first message',
  bridge:
    'Here the server held two tokens before sending text. What decides the wait if it sends each token immediately?',
  score: 'Explains why punctuation is insufficient and how to confirm the final result.',
  notes: {
    title: 'Which count do you need?',
    paragraphs: [
      'The model and decoding rule produce tokens. The server decides when to send text to the app. A server can group pieces or split decoded text across messages. It can also send a status with no text.',
      'To count a piece of displayed text, use the matching tokenizer on the whole text. For the number of tokens the service counted, check its usage report. It may include tokens you never saw.',
      'The stream here is a teaching example. In the OpenAI Responses API, a text update and a successful completion are separate events. Incomplete responses and errors need their own handling.',
      'A lost connection can leave the server finished, still generating or cancelled. Unknown describes what the app knows. This example saves results under request ID R7. Real services may require a response ID or offer no lookup at all. In that case keep the text marked as interrupted and offer a fresh request.',
    ],
    references: ['Hugging Face · Text generation', 'OpenAI · Streaming API responses'],
  },
}

export const introductions: Record<string, string> = {
  first: 'Read row 1 across, then follow its chosen token to the input in row 2.',
  second: 'The prefix grows by one token. The server still holds both pieces.',
  stream: 'Two text tokens reach the app in one event. The model makes no new choice.',
  third: 'Compare the next prediction with what the app has actually received.',
  finish: 'Compare the server’s stopping reason with the text on screen.',
  recover: 'Replay the disconnect. Check request R7.',
  check: 'Try a different request. The log shows two messages with hidden contents.',
}

export const readings = {
  predict: {
    title: 'What is the app starting with?',
    paragraphs: [
      'Read the blue question and the first yellow tile separately. “What time?” asks for a time but gives no evidence about one. The example traces a possible string.',
      'Picture the service, the network and the app. Think about which of them could already have the rest of the reply.',
    ],
  },
  first: {
    title: 'Which kind of decoding happens here?',
    paragraphs: [
      'A generation rule selects one token ID using the scores. The tokenizer’s decoder renders that ID as text. The small mark on the tile shows the space before “At”.',
      'The model works with IDs. The server can continue producing them even while the app has an empty screen.',
    ],
  },
  second: {
    title: 'What if the first choice had been “Around”?',
    paragraphs: [
      'The second row would start from “What time? Around”. Its scores could change because the last position has a different input. Some choices might still be plausible in both rows.',
      'This loop is autoregressive generation. Each selected ID becomes part of the input for the next step. The server can reuse work for the unchanged part.',
    ],
  },
  stream: {
    title: 'What does grouping cost the reader?',
    paragraphs: [
      'If the server sends “ At” immediately, the reader gets a preview sooner. Here the server waits for “ noon”. Both pieces travel in one message, saving a send.',
      'The event count depends on delivery policy. A stream can also include a status update with no text. Measure when the app actually displays something.',
    ],
  },
  third: {
    title: 'What can punctuation prove?',
    paragraphs: [
      'A full stop may end one sentence while a second sentence is still coming. A two-token limit could also leave the app with words and no punctuation.',
      'Render the text as a preview. Wait for the service to report how generation ended before treating a structured result as final.',
    ],
  },
  finish: {
    title: 'Which part of the reply is missing?',
    paragraphs: [
      'With END, three text tokens and one stopping token give four choices. The two text events display the reply. A separate status confirms completion.',
      'With the two-token limit, the server confirms the cap stopped generation. With Disconnect, the app loses evidence about how generation ended. Two identical previews can need different handling.',
    ],
  },
  recover: {
    title: 'Why check R7 before starting R8?',
    paragraphs: [
      'A lookup asks about the original work. It can recover a stored reply or tell the app to keep waiting. A second lookup still concerns R7.',
      'A retry requests new work. It could cost another call and produce a different reply. If a service has no lookup, keep the interruption visible and let the user decide whether to try again.',
    ],
  },
  check: {
    title: 'What does the log actually show?',
    paragraphs: [
      'Treat each box as a message with an unopened envelope. Identify which quantity the log counts. What evidence would you need to connect that count to model output?',
    ],
  },
}
