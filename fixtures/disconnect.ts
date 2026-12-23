// R7 is the ID of the original request in a simulated service that saves status and text.
// The lab can see the server. The app can only use evidence that reached it.
export const scenarios = [
  { id: 'finished', label: 'Finished' },
  { id: 'running', label: 'Generating' },
  { id: 'cancelled', label: 'Cancelled' },
] as const
type Scenario = (typeof scenarios)[number]['id']
export type Recovery = Scenario | 'saved' | 'waiting' | 'longer' | 'stopped' | 'retry'

const unknown =
  'Now replay the disconnect case. The stream broke after “At noon.” No final status arrived. The app keeps the text and shows Unknown because all three cases look the same from its side.'
const lookup =
  'This service saved the request under ID R7. Look it up over a new connection to see what happened.'
const fallback =
  'If the service can’t look up R7, keep the text marked as interrupted. Offer a fresh request and warn that the original may still be running.'

type Run = {
  scenario: Scenario
  server: 'Finished' | 'Generating' | 'Cancelled'
  app: 'Unknown' | 'Complete' | 'In progress' | 'Cancelled'
  action: string
  next: Recovery
  serverText: string
  reply: string
  detail: string
  takeaway: string
  lookups: number
}

const partial = 'At noon.'
const extended = 'At noon. Bring ID.'
const lost = {
  app: 'Unknown',
  action: 'Look up R7',
  lookups: 0,
  reply: partial,
  takeaway: lookup,
} as const
const finished = {
  ...lost,
  scenario: 'finished',
  server: 'Finished',
  serverText: partial,
  next: 'saved',
  detail: 'The server finished and saved the reply. Its confirmation was lost.',
} as const
const running = {
  ...lost,
  scenario: 'running',
  server: 'Generating',
  serverText: 'At noon. Bring…',
  next: 'waiting',
  detail:
    'Here the server keeps writing. It adds “Bring…” after the connection breaks, but the app never sees that word on the stream.',
} as const
const cancelled = {
  ...lost,
  scenario: 'cancelled',
  server: 'Cancelled',
  serverText: partial,
  next: 'stopped',
  detail:
    'In this case the server detects the broken connection and cancels generation before it finishes.',
} as const
export const runs: Record<Recovery, Run> = {
  finished,
  running,
  cancelled,
  saved: {
    ...finished,
    lookups: 1,
    app: 'Complete',
    action: 'Reset',
    next: 'finished',
    detail:
      'The server returned a saved reply and confirmed R7 finished. The app can mark “At noon.” complete even though the text hasn’t changed.',
    takeaway: fallback,
  },
  waiting: {
    ...running,
    lookups: 1,
    app: 'In progress',
    action: 'Check again',
    next: 'longer',
    detail:
      'R7 is still running. The app keeps the text provisional. It can wait and check R7 again, or resume the stream if the service supports it.',
    takeaway:
      'A new request could duplicate the work. Check again to see what the server saved for R7.',
  },
  longer: {
    ...running,
    lookups: 2,
    server: 'Finished',
    serverText: extended,
    reply: extended,
    app: 'Complete',
    action: 'Reset',
    next: 'running',
    detail:
      'This time the server confirms R7 finished. The app replaces its preview with the saved reply, including the sentence it missed.',
    takeaway:
      'Both lookups used R7. The app recovered the missing text without generating a second reply or repeating “At noon.”',
  },
  stopped: {
    ...cancelled,
    lookups: 1,
    app: 'Cancelled',
    action: 'Retry as R8',
    next: 'retry',
    detail:
      'The server confirms it cancelled R7. “At noon.” stays visible as a partial reply. There’s no finished answer to retrieve.',
    takeaway:
      'The app can offer a retry. If you choose it, the same prompt starts a new request with its own ID, R8.',
  },
  retry: {
    ...cancelled,
    lookups: 1,
    app: 'Complete',
    server: 'Finished',
    serverText: 'At 12:00.',
    reply: 'At 12:00.',
    action: 'Reset',
    next: 'cancelled',
    detail:
      'The app sent “What time?” again. R8 finished and returned a new reply. R7 stays cancelled and its partial text remains separate.',
    takeaway:
      'A retry can give a different answer. Only confirmation for R8 lets the app mark this new reply complete.',
  },
}

export function recoveryStep(id: Recovery) {
  const run = runs[id]
  const retry = id === 'retry'
  const events = [
    {
      actor: 'app',
      verb: 'loses connection to',
      target: 'server',
      payload: 'R7 · No final status',
    },
    {
      actor: 'server',
      verb: 'records the state of',
      target: 'model',
      payload: runs[run.scenario].server,
    },
  ]
  function check(status: string) {
    events.push(
      { actor: 'app', verb: 'looks up the original request on', target: 'server', payload: 'R7' },
      { actor: 'server', verb: 'returns the saved status to', target: 'app', payload: status },
    )
  }
  if (run.lookups)
    check(
      { finished: 'Complete · ' + partial, running: 'In progress', cancelled: 'Cancelled' }[
        run.scenario
      ],
    )
  if (run.lookups === 2) check('Complete · ' + run.reply)
  if (retry)
    events.push(
      {
        actor: 'app',
        verb: 'sends a new request to',
        target: 'server',
        payload: 'R8 · What time?',
      },
      {
        actor: 'server',
        verb: 'confirms a new reply to',
        target: 'app',
        payload: 'R8 · ' + run.reply,
      },
    )
  const start = unknown + ' ' + runs[run.scenario].detail
  const history = [start]
  if (run.lookups) history.push('The app reconnects and looks up the original request, R7.')
  if (id === 'longer') history.push('R7 is still running, so the app waits and checks again.')
  if (retry) history.push('The server confirms it cancelled R7. You choose to retry.')
  if (run.lookups) history.push(run.detail)
  history.push('The app shows “' + run.reply + '” with status ' + run.app + '.', run.takeaway)
  return {
    key: 'recover',
    status: 'Deep dive',
    heading: 'After Disconnect',
    explanation: run.lookups ? run.detail : start,
    transcript: history.join(' '),
    events,
    metrics: [
      { name: 'Lookups', value: run.lookups, unit: 'status checks for R7' },
      { name: 'Retries', value: Number(retry), unit: 'new requests after R7' },
    ],
  }
}
