// Simulated timings. Reply changes output length, Compare changes the input or wait.
export const original = {
  inputTokens: 400,
  queueMs: 200,
  prefillMs: 600,
  outputTokens: 21,
  tokensPerSecond: 20,
}
export type Timing = typeof original
export function measure(timing: Timing) {
  const { queueMs, prefillMs, inputTokens, outputTokens, tokensPerSecond } = timing
  if (
    ![inputTokens, outputTokens].every((n) => Number.isSafeInteger(n) && n > 0) ||
    ![queueMs, prefillMs].every((n) => Number.isFinite(n) && n >= 0) ||
    !Number.isFinite(tokensPerSecond) ||
    tokensPerSecond <= 0
  )
    throw new RangeError('Expected positive token counts and rate, and nonnegative durations')
  const firstMs = queueMs + prefillMs
  const intervals = outputTokens - 1
  const gapMs = 1000 / tokensPerSecond
  const remainingMs = intervals * gapMs
  return { ...timing, firstMs, intervals, gapMs, remainingMs, finishMs: firstMs + remainingMs }
}
export function seconds(ms: number) {
  return ms / 1000 + ' s'
}

const longer = { ...original, inputTokens: original.inputTokens * 2, prefillMs: 1000 }
const busier = { ...original, queueMs: 600 }
const base = measure(original)
const first = seconds(base.firstMs)
const output = base.outputTokens
const rate = base.tokensPerSecond + ' tokens/s'
const gaps = base.intervals + ' gaps'
const duration = seconds(base.remainingMs)
const prompt = base.inputTokens + ' tokens'
export const runs = [
  { id: 'original', label: 'Original', timing: original },
  { id: 'double', label: 'Double input', timing: longer },
  { id: 'queue', label: 'Longer queue', timing: busier },
]
export const actors = ['app', 'queue', 'model', 'cache', 'server', 'check']
export const labels = [
  'Predict',
  'Queue',
  'Prefill',
  'KV cache',
  'Decode',
  'Reply',
  'Compare',
  'Batch',
  'Check',
]
export const goals = [
  'Explain the wait for “At”.',
  'Show how the model reuses work.',
  'Count gaps between tokens.',
  'Compare delay and throughput.',
]
export const prediction = {
  question: 'Same chat, same server. If the reply is shorter, will you see “At” sooner?',
  choices: [
    {
      label: 'Yes, there’s less to write',
      feedback:
        'Fewer tokens can bring the finish closer. Follow the clock to see what the server does before it sends “At”.',
    },
    {
      label: 'No, the first word can take just as long',
      feedback:
        'Right. The server still has the same chat to process. Try both reply lengths on the Reply step.',
    },
  ],
}

export const questionText = 'What time?'
// Each entry is one fictional token, including its leading space when present.
export const fullReply = [
  ' At',
  ' noon',
  ' tomorrow',
  '.',
  ' Meet',
  ' me',
  ' at',
  ' the',
  ' café',
  ' by',
  ' the',
  ' park',
  ' and',
  ' bring',
  ' the',
  ' notes',
  ' from',
  ' our',
  ' last',
  ' call',
  '.',
]
export const shortReply = [fullReply[0], fullReply[1], '.']
export function selection(run: string, short: boolean) {
  return short ? run + '_short' : run
}
export const secondMs = base.firstMs + base.gapMs
export const challenge = measure({ ...original, outputTokens: 11 })
const givens = `The first token appears at ${first}. The reply has ${challenge.outputTokens} visible tokens in total. After the first, tokens arrive at ${rate}.`
const question =
  givens +
  ' How long from Send to the last visible token, and how many gaps did you count? Assume even delivery and no extra delay.'
const inputMetric = (value: number) => ({ name: 'Input tokens', value, unit: 'tokens' })
const firstMetric = (value: number) => ({ name: 'First token', value, unit: 'ms' })
const outputMetric = (value: number) => ({ name: 'Reply tokens', value, unit: 'tokens' })
const elapsed = (value: number) => ({ name: 'Since Send', value, unit: 'ms' })
function describeStart(t: Timing) {
  return `${t.inputTokens} input tokens. Queue ${seconds(t.queueMs)}, prefill ${seconds(t.prefillMs)}. The app shows “At” at ${seconds(measure(t).firstMs)}.`
}
const objective = 'Find out what makes a reply slow to start or slow to finish.'
const opening = `You ask “${questionText}” This time the app includes the chat history and sends each token to the screen immediately. Start the clock at Send.`
const predict = {
  key: 'predict',
  status: 'Prediction',
  heading: 'What happens after Send?',
  explanation: opening,
  transcript: `${objective} ${opening} The chat and question total ${prompt}. The clock starts at 0 s when you press Send. ${prediction.question}`,
  events: [{ actor: 'app', verb: 'sends', target: 'queue', payload: questionText }],
  metrics: [inputMetric(base.inputTokens)],
}
const queue = {
  key: 'queue',
  status: 'Mechanism',
  heading: 'Why is the screen blank?',
  explanation: `The server is busy with other chats. It puts your request in a queue, a line of requests waiting for a turn. Until a spot opens, the model can’t start reading your ${prompt}.`,
  transcript: `At 0 s the app sends ${prompt}. The server is busy with other chats, so your request waits in a queue. The model can start reading at ${seconds(base.queueMs)}. No reply tokens have appeared yet.`,
  events: [
    { actor: 'app', verb: 'sends the prompt to', target: 'queue', payload: prompt },
    {
      actor: 'queue',
      verb: 'releases request to',
      target: 'model',
      payload: seconds(base.queueMs),
    },
  ],
  metrics: [elapsed(base.queueMs), outputMetric(0)],
}
const prefillWork = `The model processes all ${prompt} and scores possible first tokens. This is called prefill. The question “${questionText}” and the clue “Let’s meet at noon” make “At” a likely start. The server uses the scores to pick “At”.`
const prefill = {
  key: 'prefill',
  status: 'Mechanism',
  heading: 'Why start with “At”?',
  explanation: prefillWork,
  transcript: `${prefillWork} After ${seconds(base.queueMs)} in the queue and ${seconds(base.prefillMs)} of prefill, the app shows “At”. The diamond marks that first token at ${first}.`,
  events: [
    { actor: 'model', verb: 'scores the next token for', target: 'server', payload: prompt },
    { actor: 'server', verb: 'delivers first token to', target: 'app', payload: 'At' },
  ],
  metrics: [elapsed(base.firstMs), outputMetric(1)],
}
const savedWork =
  'Follow the arrow to the key-value (KV) cache. During prefill the server saves keys and values across attention layers for each position. The next query matches keys to decide how much information to take from each value.'
const reuse =
  'Each token can only see itself and earlier tokens. Adding “At” leaves those saved pairs unchanged, so the model can reuse them. Storing them leaves less memory for other chats.'
const cache = {
  key: 'cache',
  status: 'Mechanism',
  heading: 'What did the model save?',
  explanation: savedWork,
  transcript: `The clock stays at ${first}. “At” is on screen. ${savedWork} The cache now covers ${base.inputTokens} positions. ${reuse}`,
  events: [
    {
      actor: 'model',
      verb: 'saves keys and values during prefill in',
      target: 'cache',
      payload: prompt,
    },
  ],
  metrics: [elapsed(base.firstMs), outputMetric(1)],
}
const nextPrediction = `The server feeds “At” back into the model. This decoding step adds one position to the cache. The model can use the ${base.inputTokens} earlier positions, including “Let’s meet at noon”, to score what comes next. The server picks “noon”.`
const decode = {
  key: 'decode',
  status: 'Mechanism',
  heading: 'How does “At” become “At noon”?',
  explanation: nextPrediction,
  transcript: `${nextPrediction} The cache now covers ${base.inputTokens + 1} positions. “At” appeared at ${first}. At ${rate}, one more token takes ${base.gapMs} ms. The app shows “At noon” at ${seconds(secondMs)}.`,
  events: [
    {
      actor: 'cache',
      verb: 'supplies previous keys and values to',
      target: 'model',
      payload: prompt,
    },
    { actor: 'model', verb: 'adds one position to', target: 'cache', payload: fullReply[0] },
    { actor: 'server', verb: 'sends the next token to', target: 'app', payload: fullReply[1] },
  ],
  metrics: [elapsed(secondMs), outputMetric(2)],
}
function delivery(tokens: string[]) {
  const t = measure({ ...original, outputTokens: tokens.length })
  const short = tokens === shortReply
  const explanation = short
    ? 'After “At noon” the model picks a full stop. This reply ends there. Your request still had to wait for a turn, and the model had to read the same chat before “At”.'
    : 'The model uses “At noon” to predict “tomorrow”. Then it uses “At noon tomorrow” to predict a full stop. Watch a green block fill each time the app shows another token.'
  return {
    key: 'reply',
    status: 'Result',
    heading: short ? 'Why does this end sooner?' : 'How does the reply grow?',
    explanation,
    transcript: `${describeStart(base)} ${explanation} The app displays “${tokens.join('').trim()}” one token at a time. Since “At” is already visible, ${tokens.length} tokens need ${t.intervals} more predictions. At ${rate}, each gap takes ${t.gapMs} ms. That adds ${seconds(t.remainingMs)} after “At”.`,
    events: tokens.slice(1).map((payload) => ({
      actor: 'server',
      verb: 'streams the next token to',
      target: 'app',
      payload,
    })),
    metrics: [firstMetric(base.firstMs), outputMetric(tokens.length)],
  }
}
const compareQuestion =
  'You add more chat history. If the server is just as busy, which part of the wait should you measure again?'
export const diagnosis = {
  question: compareQuestion,
  choices: [
    {
      label: 'Queue time',
      feedback:
        'The queue measures the wait for a turn. In this experiment that wait stays fixed. Choose Double input and watch the time spent reading.',
    },
    {
      label: 'Prefill time',
      feedback:
        'Exactly. The model has more input to read. Choose Double input to test your prediction.',
    },
  ],
}
function compare({ id, timing, label }: (typeof runs)[number]) {
  const t = measure(timing)
  const changed = id !== 'original'
  const difference = seconds(t.firstMs - base.firstMs)
  const explanation = !changed
    ? `Row A shows the full ${output}-token reply. Keep the answer and delivery speed fixed. Predict which part of the wait will grow, then choose Double input.`
    : id === 'double'
      ? `Row B doubles the input from ${base.inputTokens} to ${t.inputTokens} tokens. Reading the longer chat takes ${seconds(t.prefillMs)}, up from ${seconds(base.prefillMs)}. The queue stays at ${seconds(t.queueMs)}, so the extra ${difference} comes from prefill.`
      : `In row B the server is busier. Your request waits ${seconds(t.queueMs)} for a turn instead of ${seconds(base.queueMs)}. The model still reads the same ${prompt} in ${seconds(t.prefillMs)}. The extra ${difference} comes from the queue.`
  return {
    key: 'compare',
    status: 'Experiment',
    heading: !changed
      ? 'What if the chat is longer?'
      : id === 'double'
        ? 'Why did “At” move?'
        : 'What if the server is busy?',
    explanation,
    transcript:
      `Row A. ${describeStart(original)} ` +
      (changed
        ? `Row B. ${label}. ${describeStart(timing)} Only the ${id === 'double' ? 'prefill' : 'queue'} time grew. Both the first and last token arrive ${difference} later. `
        : compareQuestion + ' ') +
      `Both runs use the full ${output}-token reply with ${gaps} at ${rate}.`,
    events: [
      { actor: 'queue', verb: 'releases request to', target: 'model', payload: seconds(t.queueMs) },
      {
        actor: 'model',
        verb: 'processes prompt for',
        target: 'server',
        payload: seconds(t.prefillMs),
      },
      {
        actor: 'server',
        verb: 'delivers first token to',
        target: 'app',
        payload: seconds(t.firstMs),
      },
    ],
    metrics: [inputMetric(t.inputTokens), firstMetric(t.firstMs)],
  }
}

// A different observation window measures the entire server, not a single stream.
export const windowSeconds = 10
export const budgetMs = 1000
export const batches = [
  { label: 'Small batches', timing: original, replies: 20 },
  { label: 'Larger batches', timing: busier, replies: 30 },
].map(({ label, timing, replies }) => ({
  label,
  timing,
  replies,
  throughput: replies / windowSeconds,
  withinBudget: measure(timing).firstMs <= budgetMs,
}))
export const decision = {
  question: `Which policy meets a ${seconds(budgetMs)} first-token target for this chat?`,
  choices: batches.map(({ label, withinBudget, throughput, timing }) => ({
    label,
    feedback: withinBudget
      ? `Yes. The first token arrives at ${seconds(measure(timing).firstMs)}, within budget. Check more requests before choosing a policy for everyone.`
      : `This finishes ${throughput} replies/s overall, but our chat waits ${seconds(measure(timing).firstMs)} for its first word. Try a shorter wait for the batch to fill.`,
  })),
}
const batching =
  'A batch lets the server process several chats together. Here, waiting to fill a larger batch helps the server finish more replies per second. That rate is called throughput. The same wait delays “At” for you.'
const batch = {
  key: 'batch',
  status: 'Experiment',
  heading: 'Why would the server wait?',
  explanation: batching,
  transcript:
    `${batching} Compare the same traffic over ${windowSeconds} s. ` +
    batches
      .map(
        (b) =>
          `${b.label}. ${b.replies} replies in ${windowSeconds} s, or ${b.throughput} replies/s. For your chat, ${describeStart(b.timing)}`,
      )
      .join(' ') +
    ' ' +
    decision.question,
  events: batches.map((b) => ({
    actor: 'server',
    verb: 'delivers replies to',
    target: 'app',
    payload: b.label + ' · ' + b.throughput + ' replies/s',
  })),
  metrics: [
    { name: 'Window', value: windowSeconds, unit: 's' },
    { name: 'Target', value: budgetMs / 1000, unit: 's' },
  ],
}
const check = {
  key: 'check',
  status: 'Quick check',
  heading: 'When does the reply finish?',
  explanation: question,
  transcript: question,
  events: [{ actor: 'app', verb: 'supplies timings to', target: 'check', payload: givens }],
  metrics: [firstMetric(base.firstMs), outputMetric(challenge.outputTokens)],
}

export function insight(key: string, id: string) {
  const [run, short] = id.split('_')
  switch (key) {
    case 'queue':
      return [
        'The clock is running',
        `The yellow bar ends at ${seconds(base.queueMs)}. That’s when the model gets a turn. Even a one-word reply would have this wait.`,
      ]
    case 'prefill':
      return [
        'Time to first token (TTFT)',
        `The diamond marks when “At” appears. Add ${seconds(base.queueMs)} in the queue and ${seconds(base.prefillMs)} of prefill to get ${first} from Send. We ignore network and display time here.`,
      ]
    case 'cache':
      return ['Key-value (KV) cache', reuse]
    case 'decode':
      return [
        'Two tokens, one gap',
        `“At” is already visible at ${first}. At ${rate}, “noon” takes another 1/${base.tokensPerSecond} of a second, or ${base.gapMs} ms. The first green block marks that gap.`,
      ]
    case 'reply':
      return short
        ? [
            'Two gaps after “At”',
            `“noon” and the full stop each take ${base.gapMs} ms. Switch to Full reply and watch the diamond. “At” still appears at ${first}.`,
          ]
        : [
            'Try a shorter reply',
            `“At” is already on screen, so ${output} tokens need ${gaps}. At ${rate}, those gaps take ${duration}. Choose Short reply. Does the diamond move?`,
          ]
    default:
      return run === 'double'
        ? [
            'Same answer, later start',
            `The first word arrives later, so the whole reply shifts. The ${gaps} still take ${duration}. Try Longer queue. Which bar grows this time?`,
          ]
        : [
            'Which fix would help?',
            'Shortening the chat would leave this queue unchanged. To reduce this part of the wait, the server needs to give your request a turn sooner.',
          ]
  }
}

export function introduction(key: string, id: string) {
  const [run, short] = id.split('_')
  const steps: Record<string, string> = {
    queue: 'The clock starts at Send, even while your request waits in line.',
    prefill: 'The model reads your chat to work out how to start its reply.',
    cache: `The clock stays at ${first}. See what the model saved during prefill.`,
    decode: 'The model uses “At” and the saved clues to predict “noon”.',
    reply: short
      ? 'Fewer tokens mean fewer gaps after the first word.'
      : 'Each new token becomes part of the input for the next prediction.',
    compare:
      run === 'original'
        ? 'Keep the reply fixed and find out what can delay the first word.'
        : run === 'double'
          ? 'More chat history gives the model more input to process during prefill.'
          : 'The same chat waits longer because the server is busy.',
    batch: 'Compare your wait for “At” with how many replies the server finishes each second.',
    check: 'Time a new reply with fewer tokens. Keep the start time and delivery rate fixed.',
  }
  return steps[key]
}

export const lesson = {
  id: 'L06',
  section: 'LLM',
  title: 'Where the time goes',
  objective,
  prerequisites: ['L05'],
  sources: ['TIME', 'KV', 'PAGE'],
  scene: 'request-timing',
  assumptions: [
    'All times and counts are fictional. The prompt includes the chat history and question. There is no shared prefix cache. We ignore network, token selection and display overhead.',
    `The full reply has ${output} visible tokens and the short reply has ${shortReply.length}. “At” and “noon” each count as one token. A space belongs to the word that follows it. After the first token, the app shows one token at a time at a steady ${rate}. The clock stops at the last visible token. The app still needs a final status to confirm success.`,
    'In this model each position can attend to itself and all earlier positions. The diagram counts cached positions. Each position represents keys and values across attention layers. It counts positions, so it cannot tell you the size in bytes. Playback slows down individual stages. Read times from the labels.',
    `Compare uses separate sample timings for ${prompt} and ${longer.inputTokens} tokens. Batch compares two simulations with the same arrivals and enough requests to keep the server busy. The first-token target of ${seconds(budgetMs)} applies to the selected chat.`,
  ],
  variants: [fullReply, shortReply].flatMap((tokens) =>
    runs.map((run) => ({
      ...run,
      id: selection(run.id, tokens === shortReply),
      steps: [predict, queue, prefill, cache, decode, delivery(tokens), compare(run), batch, check],
    })),
  ),
  check: {
    question,
    answers: [
      {
        label: seconds(challenge.finishMs + challenge.gapMs),
        correct: false,
        feedback: `The first token is already visible at ${first}. Dividing all ${challenge.outputTokens} tokens by the rate counts its arrival twice.`,
      },
      {
        label: seconds(challenge.finishMs),
        correct: true,
        feedback: `After the first token, ${challenge.outputTokens} − 1 = ${challenge.intervals} gaps remain. At ${rate}, each takes ${challenge.gapMs} ms. Those gaps add ${seconds(challenge.remainingMs)}. Total time is ${first} + ${seconds(challenge.remainingMs)} = ${seconds(challenge.finishMs)}.`,
      },
      {
        label: seconds(challenge.remainingMs),
        correct: false,
        feedback: `That only times the gaps. Include the ${first} the user waits from Send to the first token.`,
      },
    ],
  },
  interview: {
    prompt:
      'At peak traffic, larger batches finish more replies per second, but chat users see a blank screen for too long. Long prompts are becoming more common. What would you measure and change?',
    expected:
      'Measure time to first visible text, queue wait and prefill separately by prompt length. Track completed replies per second and KV memory in use. If waiting for a batch pushes chats over budget, cap that wait or admit new requests between decoding steps. Keep larger batches for background work. If long prompts fill the cache, limit concurrent tokens and watch for growing queues. Raise the limit only if memory and first-token delay stay within budget under representative load.',
  },
}
export const keys = lesson.variants[0].steps.map((s) => s.key)
export const guide = {
  query: 'run',
  goalSteps: ['prefill', 'cache', 'reply', 'batch'],
  revisit: 'reply',
  retry: 'Count the gaps again',
  bridge:
    'When choosing a model, weigh the wait for the first word and the full reply against answer quality and cost.',
  score: 'Separates throughput from first-token delay and explains a batching choice.',
  notes: {
    title: 'Which clock are you reading?',
    relatedTopic: 'How tokens form a reply',
    paragraphs: [
      'Time to first token (TTFT) depends on where you measure. Here the app starts timing when you send the request and stops when the first token appears. A server log or the first text event can give a different time.',
      'During prefill the model processes the prompt and scores possible first tokens. During decoding, each new token joins the input. The model reads the earlier keys and values from the cache, so it only has to compute fresh keys and values for the position it just received.',
      'Our cache grows with the sequence. A model that attends only to a sliding window can discard older entries. Cache size also depends on the model and how it stores numbers.',
      'For one reply, count the tokens that appear after the first and divide by the time they take. For server throughput, count all finished replies and divide by the time you observed the server. Compare similar traffic and reply lengths.',
    ],
    references: [
      'OpenAI · Latency optimization',
      'Hugging Face · Cache strategies',
      'Kwon et al. · PagedAttention and batching',
    ],
  },
}

export const readings = {
  predict: {
    title: 'Where does the clock start?',
    paragraphs: [
      'Use the reader’s clock. Start at Send and choose two events to mark on it, the first visible text and the last visible text.',
      'Imagine a separate clock on the server. It can record when a token was ready. Would these clocks still agree if the app waited for a whole sentence?',
    ],
  },
  queue: {
    title: 'Can a fast model still feel slow?',
    paragraphs: [
      'Suppose the queue grows from 0.2 s to 0.6 s. Your request waits 0.4 s longer before the model can even read it. At that point it has generated zero tokens.',
      'Record when a request enters and leaves the queue. A single total time cannot tell you whether the problem is waiting or processing.',
    ],
  },
  prefill: {
    title: 'Why does the first token arrive here?',
    paragraphs: [
      'The model can process known prompt positions in parallel while the mask protects each position from later words. The last position supplies the scores for the first new token.',
      'In this simulation selection and delivery add no time. A server log, first text event and first visible text could have three different timestamps in a real app.',
    ],
  },
  cache: {
    title: 'Why count positions instead of bytes?',
    paragraphs: [
      'The cache covers the 400 prompt positions processed so far. The service has chosen “At” but has yet to feed it back in. Counting it now would put the cache one step ahead.',
      'Each position holds several arrays of numbers across attention layers. To estimate bytes you also need the number of layers, key and value dimensions, head counts and storage format. This cache holds intermediate work for this request, separate from a saved answer.',
    ],
  },
  decode: {
    title: 'Why 401 positions when two words are visible?',
    paragraphs: [
      'The model has processed 400 prompt positions plus the first chosen token. Processing that token produced the scores used to choose “noon”. Its position will be cached on the next pass.',
      'During the decode phase, the model works through new positions. The decoding rule picks each ID. The tokenizer converts IDs into text for display.',
    ],
  },
  reply: {
    title: 'Why subtract one?',
    paragraphs: [
      'Imagine a reply with just one visible token. When the diamond appears, that reply is already on screen. There are zero later gaps.',
      'For 21 tokens there are 20 gaps. At 20 tokens per second they take 1 s. Add the 0.8 s start for 1.8 s total. For 3 tokens, two gaps add 0.10 s for 0.90 s total. The first token arrives at the same time.',
    ],
  },
  compare: {
    title: 'How do I compare two runs fairly?',
    paragraphs: [
      'Use the full 21-token reply in both rows. Measure the wait for a turn and the work of processing input separately. Keep the delivery rate at 20 tokens per second.',
      'Two first tokens could both appear at 1.2 s for different reasons. Compare the lengths of the segments before each diamond. A longer input need not double processing time.',
    ],
  },
  batch: {
    title: 'Does one fast chat prove the policy works?',
    paragraphs: [
      'A server finishing 30 replies in 10 s averages 3 replies per second. An individual request can still wait for the group to fill. The two measurements have different denominators.',
      'Check the first visible token across many chats under the same arrival pattern. Separate long prompts and watch memory use before adopting a policy.',
    ],
  },
  check: {
    title: 'What does each end of the line mean?',
    paragraphs: [
      'The left dot is already partway through the request. The right dot is the last visible token. Identify what the app has displayed at the left dot before counting intervals.',
    ],
  },
}
