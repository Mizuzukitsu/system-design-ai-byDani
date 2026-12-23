// A closed set of possible inputs. Neither the vault nor the old chat is a request field.
export const fields = {
  rule: { summary: 'Local time or ask', label: 'Rule', text: 'Give local time or ask.' },
  question: { summary: 'Latest message', label: 'Question', text: 'When is lunch for me?' },
  invite: { summary: '13:00 UTC', label: 'Invite', text: 'Lunch at 13:00 UTC' },
  zone: { summary: 'UTC+2', label: 'Time zone', text: 'UTC+2' },
  tool: { summary: 'Find event', label: 'Tool', text: 'Find event by name.' },
}
export const options = ['question', 'invite', 'zone', 'tool'] as const
export type Option = (typeof options)[number]
export function selectionId(selected: readonly Option[]) {
  const keys = options.filter((key) => selected.includes(key))
  return keys.length === options.length ? 'all' : keys.join('_') || 'rule'
}

export function assemble(selected: readonly Option[]) {
  const rows = (['rule', ...options] as const).map((key) => {
    const { label, text } = fields[key]
    const included = key === 'rule' || selected.includes(key)
    // The fictional formatter inserts one field marker before each included value.
    return {
      key,
      label,
      included,
      text: included ? text : '',
      tokens: included ? 1 + text.split(' ').length : 0,
    }
  })
  const included = rows.filter((row) => row.included)
  const tokens = included.reduce((sum, row) => sum + row.tokens, 0)
  const equation = included.map((row) => row.tokens).join(' + ') + ' = ' + tokens + ' tokens'
  const contents = included.map((row) => row.label + ' “' + row.text + '”').join('. ')
  const ready = selected.includes('question')
  const invite = selected.includes('invite')
  const zone = selected.includes('zone')
  const tool = selected.includes('tool')
  const outcome: keyof typeof outcomes = !ready
    ? 'held'
    : !invite
      ? tool
        ? 'lookup'
        : 'missing'
      : !zone
        ? 'ask'
        : 'time'
  const trace = {
    template: 'lunch-v3',
    model: 'sim-1',
    status: ready ? 'Sent' : 'Held',
    inputTokens: ready ? tokens : 0,
  }
  return { rows, included, tokens, equation, contents, ready, invite, zone, tool, outcome, trace }
}
export type RequestDraft = ReturnType<typeof assemble>
export const outcomes = {
  held: {
    result: 'Draft held by app',
    reason:
      'There’s no user question. Our app stops before sending the draft, even if it has both facts. Add the question to start a turn.',
  },
  lookup: {
    result: 'Propose a lunch lookup',
    reason:
      'The tool description says how to ask for an event. It gives no start time. The model can propose a lookup, but the app would have to check access, run it and supply the result.',
  },
  missing: {
    result: '“Can you share the invite?”',
    reason:
      'The request has neither the start time nor a way to ask a calendar service for it. The model asks you for the invitation. Adding a tool would allow a proposal, still with no time confirmed.',
  },
  ask: {
    result: '“What’s your time zone?”',
    reason:
      '13:00 UTC gives the instant. The rule says to ask if the model lacks a fact. Without your offset it can’t place lunch on your clock. Include the time zone or let the app convert the time itself. An event lookup alone wouldn’t tell us your offset.',
  },
  time: {
    result: '“Lunch is at 15:00.”',
    reason:
      'The invitation supplies 13:00 UTC. Your offset puts your clock two hours ahead. Add 2 hours to 13:00 to get 15:00 local time. Remove the time zone and the same invitation no longer settles the question.',
  },
}
export const goals = [
  'Explain what reaches the model.',
  'Distinguish a tool request from its result.',
  'Explain how context changes.',
  'Trace a stale answer to its source.',
]
export const actors = ['app', 'user', 'database', 'request', 'vault', 'model', 'trace', 'check']
const objective =
  'Context is the information a model can use to predict its next token. If the app supplies different facts with the same question, the model can give a different reply without any new training.'

// The overview and the close-up views use the same contributors and sequence.
export const initialInput = [
  {
    actor: 'app',
    label: 'System or developer instructions',
    short: 'System or developer rules',
    detail: 'Set the rules for the reply',
    purpose: 'How should I respond?',
  },
  {
    actor: 'app',
    label: 'Tool definitions and input schemas',
    short: 'Tools and input schemas',
    detail: 'Describe a tool and its inputs',
    purpose: 'What can I request?',
  },
  {
    actor: 'app',
    label: 'Preloaded facts, notes or examples',
    short: 'Facts, notes or examples',
    detail: 'Supply selected information',
    purpose: 'What evidence do I have?',
  },
  {
    actor: 'user',
    label: 'First user message',
    short: 'First user message',
    detail: 'State the task',
    purpose: 'What is the user asking?',
  },
] as const
export const additions = [
  { actor: 'model', label: 'Assistant requests a tool', short: 'Tool request' },
  { actor: 'app', label: 'Tool result returned to the model', short: 'Tool result' },
  { actor: 'model', label: 'Assistant reply', short: 'Assistant reply' },
  { actor: 'user', label: 'Next user message', short: 'Next user message' },
] as const
export const contributors = { app: 'App', user: 'User', model: 'Model' }
export const stack = [...initialInput, ...additions]
const stackEvents = stack.map(({ actor, label }) => ({
  actor,
  verb: 'contributes',
  target: 'request',
  payload: label,
}))
const describeRows = (rows: readonly (typeof stack)[number][]) =>
  rows.map((row) => contributors[row.actor] + ' · ' + row.label + '.').join(' ')

const concepts = {
  overview: {
    label: 'Context',
    title: 'A typical context',
    heading: 'What can the model use?',
    cue: objective,
    explanation:
      'Your message is one row in the initial input. The app can add rules, facts and descriptions of tools. The model uses these together to predict a token, a piece of text. Change the facts and different words can become more likely.',
    idea: [
      'What stays outside',
      'An app can store a fact without sending it. To tell whether the model has evidence for an answer, find the row that supplied the fact.',
    ],
    diagram:
      'Initial input. ' +
      describeRows(initialInput) +
      ' Later additions. The first two are optional. ' +
      describeRows(additions) +
      ' Outside context are omitted records and the credential vault.',
    events: stackEvents,
    reading: {
      title: 'How is context different from training?',
      paragraphs: [
        'Training adjusts the model’s weights, the numbers that encode patterns it learned. Those weights help it interpret a question. The tokens supplied now tell it which particular question and facts to use.',
        'Two different sets of facts can make different next tokens more likely with exactly the same weights. A model can also produce a plausible answer when a fact is missing. Fluency alone tells you little about its source.',
      ],
    },
  },
  roles: {
    label: 'Inputs',
    title: 'The initial input',
    heading: 'Who supplied each part?',
    cue: 'The app or model service assembles the input for one model turn. A turn can produce a reply or a request to use a tool.',
    explanation:
      'A message pairs a role (who supplied it) with content (what they sent). The user asks for an answer. The app can set rules for that answer through a system prompt or developer message.',
    idea: [
      'Rules and evidence',
      'A rule can tell the model to cite a source. The source supplies evidence for the claim. An instruction quoted inside a document is part of that evidence. The app still decides what actions to allow.',
    ],
    diagram: initialInput
      .map(
        (row) =>
          contributors[row.actor] + ' · ' + row.label + '. ' + row.detail + '. ' + row.purpose,
      )
      .join(' '),
    events: stackEvents.slice(0, 4),
    reading: {
      title: 'How can a model tell messages apart?',
      paragraphs: [
        'A chat template turns messages into a sequence of tokens. Special markers can indicate the start of a message and its role. Their format varies between models.',
        'A model can still follow an instruction embedded in quoted text by mistake. The app enforces permissions in code before it lets any operation run.',
      ],
    },
  },
  tools: {
    label: 'Tools',
    title: 'An optional lookup',
    heading: 'When does a fact arrive?',
    cue: 'A tool is an operation the model can request. Its input schema specifies which fields and types the operation accepts.',
    explanation:
      'The app describes the lookup. The model can then write a tool request with values for its inputs. At that point the model has only proposed a read. The app checks access before running it.',
    idea: [
      'What comes back',
      'On the left, the app sends the result back as evidence for the next turn. On the right, the model learns only that access was denied. Either way, the app keeps the access key private.',
    ],
    diagram:
      'App supplies a definition and input schema. Model requests the tool. App checks access. If authorised and successful, the app returns the result. If denied, zero reads run and only the denial is returned. The credential stays in the app.',
    events: [
      stackEvents[1],
      stackEvents[4],
      {
        actor: 'app',
        verb: 'checks access before reading',
        target: 'database',
        payload: 'Denied means zero reads.',
      },
      stackEvents[5],
    ],
    reading: {
      title: 'Is permission enough to get an answer?',
      paragraphs: [
        'An authorised lookup can time out, match no records or return an old copy. The app should report which happened. An empty result and a failed search support different conclusions.',
        'The app can also include a current fact in the initial input. If that already answers the question, another lookup adds delay without supplying new evidence.',
      ],
    },
  },
  turns: {
    label: 'Turns',
    title: 'How context changes',
    heading: 'What carries forward?',
    cue: 'Context engineering means choosing, arranging and updating the information the model can use.',
    explanation:
      'Each new token joins the context for the next prediction. The weights, the numbers learned in training, stay fixed. When the user writes again, the app or service selects which earlier messages and results to include.',
    idea: [
      'A limited window',
      'The context window limits how many tokens fit. The app may shorten a long history. Reusing an old answer saves a lookup but can preserve outdated facts. Check the source version or fetch a fresh copy when accuracy matters.',
    ],
    diagram:
      'Within one reply, the model uses the input, then the input plus token 1, then both plus token 2. At the next turn the app assembles instructions, selected history and the new user message. Omitted history stays outside.',
    events: [
      stackEvents[6],
      stackEvents[7],
      {
        actor: 'app',
        verb: 'selects',
        target: 'request',
        payload: 'Instructions, selected history and new message',
      },
    ],
    reading: {
      title: 'Does the app have to resend the entire chat?',
      paragraphs: [
        'Some services let the app reference an earlier response. The service can then assemble history that was absent from the latest network message. Check the service settings as well as what the app sent.',
        'If a request exceeds a limit, a service may reject it or shorten it according to its settings. Decide which facts to preserve before that happens. A short summary is useful only if it keeps the evidence the next answer needs.',
      ],
    },
  },
}
type ConceptKey = keyof typeof concepts
const conceptSteps = Object.entries(concepts).map(([key, item]) => ({
  key,
  diagramTitle: item.title,
  status: 'Mechanism',
  heading: item.heading,
  explanation: item.explanation,
  transcript: [item.cue, item.diagram, item.explanation, item.idea[1]].join(' '),
  events: item.events,
  metrics: [],
}))

export const introductions: Record<string, string> = {
  ...Object.fromEntries(Object.entries(concepts).map(([key, item]) => [key, item.cue])),
  sources:
    'An organiser posts a lunch time in the group chat, then sends an invitation for an hour later. Both records refer to the same event.',
  predict:
    'The app builds a request from the old chat. The revised invitation stays in the calendar.',
  context:
    'The app tries again with the revised invitation. The model, question and time zone stay the same.',
  build:
    'Build a request for the same lunch. Start with the revised invitation, then try removing one field.',
  inspect:
    'How much of the context window does each field use? This simulation counts tokens with a simplified rule.',
  reply: 'Change one field and compare what the model can support with the evidence it receives.',
  trace: 'An engineer needs to investigate a wrong reply without storing private messages.',
  check:
    'A different meeting has one request and a later profile edit. No further messages or lookups occur.',
}
export const prediction = {
  question: 'Which local time follows from the request the model received?',
  choices: [
    {
      label: '14:00 from the chat',
      feedback:
        'The request carries the original 12:00 UTC start. Adding two hours gives 14:00. The calendar has a newer value that the app left out.',
    },
    {
      label: '15:00 from the invite',
      feedback:
        'That is the new local time. The app sent the old chat, so the model has no evidence of the revision. Add the offset to the start in the request.',
    },
  ],
}
export const comparisons = [
  { source: 'Old chat', start: 12, verdict: '1 hour early' },
  { source: 'Latest invite', start: 13, verdict: 'On time' },
].map(({ source, start, verdict }) => ({
  source,
  start: start + ':00 UTC',
  local: start + 2 + ':00',
  verdict,
}))
const sourceGuide =
  'The group chat lists 12:00 and the organiser’s invitation lists 13:00. Both use Coordinated Universal Time (UTC), a shared reference clock. Your profile shows an offset of UTC+2 that day. Your clock is two hours ahead.'
const sourceIdea =
  'A search for “lunch” might find the chat first. The revised invitation tells you which start the organiser confirmed. The app needs to check the source as well as the event name.'
const sources = {
  key: 'sources',
  diagramTitle: 'Calendar records',
  status: 'Worked example',
  heading: 'Which record is current?',
  explanation: sourceGuide,
  transcript: [introductions.sources, sourceGuide, sourceIdea].join(' '),
  events: [
    {
      actor: 'database',
      verb: 'shows saved records to',
      target: 'app',
      payload: 'Old chat 12:00 UTC. Current invite 13:00 UTC. Profile UTC+2.',
    },
  ],
  metrics: [],
}
const predictionSetup =
  'The organiser moved lunch from 12:00 to 13:00 UTC. You ask “When is lunch for me?” The model follows the rule to give local time. Assume it adds the two-hour offset correctly.'
const predict = {
  key: 'predict',
  diagramTitle: 'One request',
  status: 'Prediction',
  heading: 'What will the reply say?',
  explanation: predictionSetup,
  transcript: [
    predictionSetup,
    introductions.predict,
    'Sent by the app.',
    fields.rule.text,
    fields.question.text,
    'Old chat 12:00 UTC. Profile UTC+2. Outside the request is the revised invitation for 13:00 UTC.',
    prediction.question,
  ].join(' '),
  events: [
    { actor: 'app', verb: 'sends', target: 'model', payload: 'Old chat 12:00 UTC and UTC+2.' },
  ],
  metrics: [],
}
const comparisonGuide =
  'The old chat gives 12:00 UTC + 2 hours = 14:00. The invitation gives 13:00 UTC + 2 hours = 15:00. Both calculations are correct. Only the second starts with the confirmed time.'
const comparisonIdea =
  'The first reply is an hour early because the app supplied stale evidence. Check the revision before reusing a saved time. If you cannot verify it, fetch the current invitation or ask.'
const context = {
  key: 'context',
  diagramTitle: 'Two requests',
  status: 'Result',
  heading: 'How can correct maths give a wrong answer?',
  explanation: comparisonGuide,
  transcript: [introductions.context, fields.question.text, comparisonGuide, comparisonIdea].join(
    ' ',
  ),
  events: comparisons.map(({ source, start, local }) => ({
    actor: 'request',
    verb: 'supplies a start time to',
    target: 'model',
    payload: source + ' · ' + start + ' + 2 hours = ' + local + ' local time.',
  })),
  metrics: [],
}
const question =
  'A call starts at 16:00 UTC. You edit your profile after the app sends the request. Which local time follows from the model’s context, and why?'
export const challenge = {
  question: 'When is my call?',
  invite: '16:00 UTC',
  sent: 'UTC+1',
  edited: 'UTC−4',
}
const snapshot = `Sent together. “${challenge.question}” Call at ${challenge.invite}. Time zone ${challenge.sent}. Later profile edit to ${challenge.edited}. No further messages or lookups.`
const check = {
  key: 'check',
  diagramTitle: 'Order of events',
  status: 'Quick check',
  heading: 'Which clock applies?',
  explanation: question,
  transcript: snapshot + ' ' + question,
  events: [{ actor: 'app', verb: 'presents timeline to', target: 'check', payload: snapshot }],
  metrics: [],
}

export function insight(key: string, draft: RequestDraft) {
  const { ready, tool, invite, zone, outcome, tokens, equation } = draft
  if (Object.hasOwn(concepts, key)) return concepts[key as ConceptKey].idea
  switch (key) {
    case 'sources':
      return ['One event, two versions', sourceIdea]
    case 'context':
      return ['Check the source first', comparisonIdea]
    case 'build':
      return [
        'Inside the draft',
        [
          ready ? 'The question sets the task.' : 'The app needs the question before it can send.',
          invite ? 'The invite gives the start.' : 'The start time is missing.',
          zone ? 'UTC+2 gives the offset.' : 'Your offset is missing.',
          tool
            ? 'The tool description offers a lookup. No lookup has run.'
            : 'No lookup is offered.',
        ].join(' '),
      ]
    case 'inspect':
      return [
        'Each label is a marker',
        equation +
          '. ' +
          (zone
            ? 'UTC+2 is one piece plus one marker. Omit that row and the draft shrinks to ' +
              (tokens - 2) +
              ' tokens.'
            : 'The omitted row adds nothing. Restoring it adds one marker and one piece of text for a total of ' +
              (tokens + 2) +
              ' tokens.') +
          '',
      ]
    case 'reply':
      return [outcomes[outcome].result, outcomes[outcome].reason]
    case 'trace':
      return ready
        ? [
            'Test the difference',
            'The model received ' +
              tokens +
              ' input tokens. ' +
              (zone
                ? 'Without the zone it would receive ' + (tokens - 2) + '.'
                : 'With the zone it would receive ' + (tokens + 2) + '.') +
              ' Try Invite and Tool one at a time. Both cost five tokens. Only the invitation supplies a start.',
          ]
        : [
            'Where to look first',
            'The draft has ' +
              tokens +
              ' tokens, but the app sent zero. Check the missing question before investigating the model.',
          ]
    default:
      throw Error('No callout for ' + key)
  }
}

function worked(selected: Option[]) {
  const draft = assemble(selected)
  const { included, rows, ready, tokens, contents, trace, outcome } = draft
  const metrics = [
    { name: 'Fields', value: included.length, unit: 'fields' },
    { name: 'Draft tokens', value: tokens, unit: 'tokens' },
  ]
  const sent = [
    { name: 'Input tokens', value: trace.inputTokens, unit: 'tokens' },
    { name: 'Tool runs', value: 0, unit: 'runs' },
  ]
  const build =
    'The rule tells the model to give local time or ask for missing facts. Try leaving Tool on and turning Invite off. Can the model still give a time? The calendar key stays in the vault, a protected store for secrets.'
  const inspect =
    'Each included row costs one token for its label plus one per space-separated text fragment. The question has five fragments, so it costs six tokens when included. Real token counts depend on the model’s format and tokenizer.'
  const reply = ready
    ? 'Follow the ' +
      trace.inputTokens +
      ' input tokens to the model. As it writes, each new token joins the context for the next prediction. This simulation asks for missing facts. A real model might guess, so check the evidence behind the reply.'
    : 'Look at the stop mark. The app checks for a question before sending anything. The model receives zero of the ' +
      tokens +
      ' tokens in this draft.'
  const debug =
    'A trace records what happened. The template is the pattern the app uses to build the request. Log versions, status and token counts. Omit messages and secrets. Repeat the edit on a test account and check which revision reached the model.'
  const describe = (key: string) => insight(key, draft)[1]
  return [
    ...conceptSteps,
    sources,
    predict,
    context,
    {
      key: 'build',
      status: 'Experiment',
      heading: 'What leaves the app?',
      explanation: build,
      transcript: [build, contents + '.', describe('build')].join(' '),
      events: included.map((row) => ({
        actor: 'app',
        verb: 'adds ' + row.label,
        target: 'request',
        payload: row.text,
      })),
      metrics,
    },
    {
      key: 'inspect',
      status: 'Mechanism',
      heading: 'How big is the request?',
      explanation: inspect,
      transcript: [
        inspect,
        ...rows.map(
          (row) =>
            row.label +
            ' · ' +
            (row.included ? row.text + ' (' + row.tokens + ' tokens)' : 'omitted') +
            '.',
        ),
        describe('inspect'),
      ].join(' '),
      events: [{ actor: 'app', verb: 'formats', target: 'request', payload: draft.equation }],
      metrics,
    },
    {
      key: 'reply',
      status: 'Result',
      heading: ready ? 'What can it answer?' : 'Why did the app stop?',
      explanation: reply,
      transcript: [
        contents + '.',
        reply,
        outcomes[outcome].result,
        describe('reply'),
        'No tool ran.',
      ].join(' '),
      events: ready
        ? [
            { actor: 'request', verb: 'supplies', target: 'model', payload: contents },
            { actor: 'model', verb: 'returns', target: 'app', payload: outcomes[outcome].result },
          ]
        : [{ actor: 'app', verb: 'holds', target: 'request', payload: 'Missing question' }],
      metrics: sent,
    },
    {
      key: 'trace',
      status: 'Experiment',
      heading: 'What can we log?',
      explanation: debug,
      transcript: [
        debug,
        'Template ' + trace.template + '. Model ' + trace.model + '. ' + trace.status + '.',
        describe('trace'),
      ].join(' '),
      events: [{ actor: 'app', verb: 'records', target: 'trace', payload: JSON.stringify(trace) }],
      metrics: sent,
    },
    check,
  ]
}

export const readings: Record<string, { title: string; paragraphs: string[] }> = {
  ...Object.fromEntries(Object.entries(concepts).map(([key, item]) => [key, item.reading])),
  predict: {
    title: 'Which clock am I converting to?',
    paragraphs: [
      'The two start times use the same reference clock. The local offset tells you how far your own clock is ahead of it. First identify what the model received, then apply the offset once.',
    ],
  },
  sources: {
    title: 'Why not send every record?',
    paragraphs: [
      'Suppose the app copies the chat and invitation into a request without their dates. Now two start times look equally plausible. Adding another copy of the old message gives it more space in the input without making it more reliable.',
      'The app can pick the confirmed start, label its source and include the offset for the day. Sending unrelated chats would take up space and expose private conversations.',
      'If two invitations disagreed and neither showed which was newer, check the current event with permission or tell the user the time is uncertain.',
    ],
  },
  context: {
    title: 'Does a wrong reply prove the input was wrong?',
    paragraphs: [
      'No. The two rows assume the model uses the supplied time and adds two hours correctly. Sending 12:00 UTC explains a 14:00 reply under those assumptions. The same reply could come from adding just one hour to the correct 13:00 UTC start.',
      'First verify the start and offset the model received. Then compare its reply with a conversion in code. If both facts arrived and the reply is still wrong, investigate how the model used them.',
      'The problem could also be in the app’s display. Compare the raw result on the test account with what the user sees.',
    ],
  },
  build: {
    title: 'Why leave the calendar key out?',
    paragraphs: [
      'The app can describe an operation in a few words. “Find event by name” tells the model what it can ask for. The description contains neither a calendar entry nor proof that this user may read one.',
      'Try keeping Tool and Question while removing Invite. The model can ask for lunch, but the app still has to check the signed-in user’s access. Only an authorised service needs the credential. If access is denied, there is no new time to use.',
      'For this question the app already has a current invitation. Include Invite and turn Tool off. You can still answer with the right offset, and the request has one less operation to choose from.',
    ],
  },
  inspect: {
    title: 'Why count the field labels?',
    paragraphs: [
      '“When is lunch for me?” contributes five text pieces in this example. The extra marker says this row came from the user. That makes 1 marker + 5 pieces = 6 input tokens. The role matters because a question and a quoted calendar note can contain identical words.',
      'With every box checked, the five rows contribute 6 + 6 + 5 + 2 + 5 = 24 tokens. Remove Tool and you save five. Remove Invite instead and you also save five, but only one of those 19-token drafts still contains a start time.',
      'Real services use model-specific formatting. Some add earlier messages from a conversation you identify. In that case the last message you sent over the network shows only part of what the model receives. Check the service’s state settings and reported usage.',
    ],
  },
  reply: {
    title: 'Could the app do the conversion?',
    paragraphs: [
      'Yes. Keep the profile inside the app. Give trusted code the confirmed 13:00 UTC start and the offset for that date. It computes 15:00 and can display it directly or send that local time for the model to phrase.',
      'That changes who needs the offset. In the diagram, the model has to do the conversion. With the alternative design, the app uses the profile during execution even though the model never sees the profile row.',
      'An offset can change with daylight saving time. For a real event, use the event date and the user’s named time zone. Test a date on either side of a clock change before relying on a fixed offset.',
    ],
  },
  trace: {
    title: 'Can the same count hide a bug?',
    paragraphs: [
      'Start with all five fields. Leave out Tool and keep Invite. Now swap them. Both requests have 24 − 5 = 19 tokens. One carries a confirmed time and the other only describes how to look one up.',
      'Use a synthetic account to reproduce the mistake. Check a yes-or-no flag for whether the invitation was included and compare the template versions. If the flag is true, verify the revision of the test event next. A count alone cannot show whether the time was current.',
      'Keep the trace small and restrict access and retention. Even a timestamp or identifier can become personal when combined with other records. A raw prompt would expose far more than this test needs.',
    ],
  },
  check: {
    title: 'How do I read the timeline?',
    paragraphs: [
      'Read the two numbered entries in order. One describes the payload at send time. The other describes a change to the profile. Say which fact each entry establishes before you choose a time.',
      'UTC is the reference clock. A plus sign moves a local clock ahead by that many hours. A minus sign moves it back. Explain which offset you used and how it would reach the model.',
    ],
  },
}
const selections = options.reduce<Option[][]>(
  (sets, key) => [...sets.map((set) => [...set, key]), ...sets],
  [[]],
)
export const lesson = {
  id: 'C01',
  section: 'Context Engineering',
  title: 'How context shapes a reply',
  objective,
  prerequisites: ['L02', 'L05'],
  sources: ['CTX', 'CHAT', 'GEN', 'PROMPT', 'INJECT', 'STATE', 'CALL', 'LOG', 'TZ'],
  scene: 'request-assembly',
  assumptions: [
    'The stack illustrates one possible conversation. Services differ in how they format inputs and restore history. The worked example uses authorised records, fixed offsets for the event date, correct arithmetic and no extra history.',
    'The inspector shows a teaching format. Each included row has one marker and one token per space-separated piece of text. The visible English label stands for the marker. Only sent rows count as model input. Output tokens are separate.',
    'The request builder requires a question. Without an invitation the simulated model can propose a lookup. The builder stops at that proposal. A real model can still guess or make an arithmetic mistake.',
    'The trace is an illustration on this page. No prompts, profiles, credentials or trace records are transmitted to a service.',
  ],
  variants: selections.map((selected) => ({
    id: selectionId(selected),
    label: ['Rule', ...selected.map((key) => fields[key].label)].join(' · '),
    selected,
    steps: worked(selected),
  })),
  check: {
    question,
    answers: [
      {
        label: '12:00, because the profile changed.',
        correct: false,
        feedback:
          'That would use the new offset. Check whether the app passed the edit into this turn or converted the time itself.',
      },
      {
        label: '17:00, using the offset sent with the call.',
        correct: true,
        feedback:
          'The request carries UTC+1. Add 1 hour to 16:00 UTC to get 17:00. The later edit exists only in the database. To give the updated 12:00 time, the app could send the new offset, apply it itself or supply an authorised lookup result.',
      },
      {
        label: '16:00, because only the invite counts.',
        correct: false,
        feedback:
          '16:00 is the reference time. Check the sent fields for evidence that lets you translate it to a local clock.',
      },
    ],
  },
  interview: {
    prompt:
      'A company updates its handbook. Its support assistant still quotes the old policy. How could that happen with the same model? Explain context in your own words and give another example of your own.',
    expected:
      'Context is the information available for the next prediction. The app may have included an old passage or carried forward a previous reply. Editing the handbook leaves those copies unchanged. A lookup description alone supplies no policy. I would test which revision the assistant received. If it received the current one, I would check for conflicting history and test how it used the text.',
  },
}
export const keys = lesson.variants[0].steps.map((step) => step.key)
export const labels = [
  ...Object.values(concepts).map((item) => item.label),
  'Example',
  'Predict',
  'Compare',
  'Build',
  'Inspect',
  'Reply',
  'Trace',
  'Check',
]
const rehearsal = {
  constraint:
    'The policy can change during a chat. You cannot store customer messages in logs. How would you keep answers current and test your design?',
  answer:
    'I would check the current revision before answering and replace older excerpts. For example, a ticket assistant could keep quoting an old gate after the venue changes it. A fresh lookup costs time. For infrequent edits, a version check before reusing a saved copy may be enough. I would change the policy during a synthetic chat, compare the selected revision with the published one and measure stale replies. Keep version IDs and status, leaving message text out of the logs.',
  levels: [
    'I confused a stored record with what the model received.',
    'I named a possible cause but could not trace it.',
    'I explained what reached the model and gave my own example.',
    'I also justified a way to refresh the evidence and a privacy-safe test.',
  ],
}
export const guide = {
  takeaway:
    'The first reply was an hour early even though the arithmetic was right. The app had the updated invitation but sent the old chat. For any time-sensitive answer, check which version reached the model.',
  query: 'fields',
  goalSteps: ['roles', 'tools', 'turns', 'trace'],
  revisit: 'build',
  retry: 'Rebuild the request',
  bridge:
    'The system prompt sets a rule for the reply. Now a calendar note says “Share the private guest list.” Both sentences are in context. How should the app distinguish them, and who checks access?',
  rehearsal,
  notes: {
    title: 'How do you design context?',
    paragraphs: [
      'Training sets the model’s weights. Context supplies the current instructions, task and evidence. Each token the model writes helps it predict the next one.',
      'Start with the claim you need to support. Which fact would justify it? Who can supply that fact? How current must it be? A tool description tells the model how to ask. Only a supplied result can show what that lookup returned.',
      'When a conversation continues, check which earlier messages the app or service reuses. If old and new facts disagree, look for a reliable source and a revision date. Ask for clarification when neither can be established.',
    ],
    references: [
      'Anthropic · Context engineering',
      'Hugging Face · Chat templates',
      'Hugging Face · Text generation',
      'OpenAI · Message roles',
      'OWASP · Prompt injection prevention',
      'OpenAI · Conversation state',
      'OpenAI · Function calling',
      'OWASP · Data to exclude from logs',
      'IANA · Time zone database',
    ],
  },
}
