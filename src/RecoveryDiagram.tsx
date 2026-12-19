import type { ReactNode } from 'react'
import { runs, type Recovery } from '../fixtures/disconnect'
import { Label, Packet, packetArrival } from './Artwork'
import { Cable, CafeDesk, Server } from './ReplyArt'

type Props = { recovery: Recovery; small: boolean; reduced: boolean }
const tones = {
  Finished: 'var(--mint)',
  Complete: 'var(--mint)',
  Generating: 'var(--apricot)',
  'In progress': 'var(--apricot)',
  Cancelled: '#ffd6ca',
  Unknown: '#ffd6ca',
}

// Both versions share one SVG clock. Scrubbing back restores the original evidence.
function Reveal({
  after,
  before,
  children,
}: {
  after: number
  before?: ReactNode
  children: ReactNode
}) {
  if (!after) return <>{children}</>
  return (
    <>
      {before && (
        <g aria-hidden="true" opacity="0" data-before="">
          {before}
          <set attributeName="opacity" to="1" dur={after + 's'} />
        </g>
      )}
      <g>
        {children}
        <set attributeName="opacity" to="0" dur={after + 's'} />
      </g>
    </>
  )
}

function Snapshot({
  status,
  text,
  small,
  writing = false,
}: {
  status: keyof typeof tones
  text: string
  small: boolean
  writing?: boolean
}) {
  const [first, ...more] = text.split(/(?<=\.) /)
  return (
    <g data-status={status}>
      <Label
        x={0}
        y={0}
        text={status}
        size={small ? 16 : 19}
        fill={tones[status]}
        padding={small ? 10 : 17}
      />
      <text data-label="" y={small ? 43 : 54} fontSize={small ? 18 : 22}>
        {first}
      </text>
      {more.length > 0 && (
        <text data-label="" y={small ? 70 : 87} fontSize={small ? 17 : 20}>
          {writing
            ? Array.from(more.join(' '), (letter, i) => (
                <tspan key={i}>
                  {letter}
                  <set attributeName="opacity" to="0" dur={0.65 + i * 0.14 + 's'} />
                </tspan>
              ))
            : more.join(' ')}
        </text>
      )}
    </g>
  )
}

// Show the server working until it saves the reply or detects the disconnect.
function Activity({
  status,
  reduced,
}: {
  status: (typeof runs)[Recovery]['server']
  reduced: boolean
}) {
  return (
    <g transform="translate(-59 -58)" stroke="#27221f" strokeWidth="2.5" data-activity={status}>
      <circle r="21" fill={tones[status]} />
      {status === 'Generating' ? (
        [-9, 0, 9].map((x, i) => (
          <circle key={x} cx={x} r="3" fill="#27221f" stroke="none">
            {!reduced && (
              <animate
                attributeName="opacity"
                values=".25;1;.25"
                dur=".48s"
                begin={i * 0.09 + 's'}
                repeatCount="3"
              />
            )}
          </circle>
        ))
      ) : status === 'Finished' ? (
        <path d="M-9 0l6 7 12 -14" strokeWidth="4" fill="none" strokeLinecap="round" />
      ) : (
        <rect x="-8" y="-8" width="16" height="16" rx="2" fill="#27221f" />
      )}
    </g>
  )
}

function Lookup({ recovery, small, reduced }: Props) {
  const run = runs[recovery]
  const edge = small ? 113 : 248
  const outbound = small ? 287 : 400
  const incoming = small ? 343 : 465
  const request =
    recovery === 'retry'
      ? 'New request R8'
      : recovery === 'longer'
        ? 'Check R7 again'
        : 'Reconnect and look up R7'
  const response =
    recovery === 'retry'
      ? 'Complete + new reply'
      : run.app === 'Complete'
        ? 'Complete + saved reply'
        : run.app
  const paths = [`M${edge} ${outbound}H${-edge}`, `M${-edge} ${incoming}H${edge}`]
  return (
    <g data-lookup="">
      {[request, response].map((label, i) => (
        <g key={label}>
          <text data-label="" y={(i ? incoming : outbound) - 13} fontSize={small ? 16 : 19}>
            {i + 1} · {label}
          </text>
          <path d={paths[i]} stroke="var(--ink)" strokeWidth="2.4" markerEnd="url(#direction)" />
          {!reduced && (
            <Packet
              order={i}
              path={paths[i]}
              color={i === 0 ? 2 : run.app === 'Complete' ? 1 : 0}
            />
          )}
          {i === 1 && !reduced && (
            <set attributeName="opacity" to="0" dur={packetArrival(0) + 's'} />
          )}
        </g>
      ))}
    </g>
  )
}

export function RecoveryDiagram({ recovery, small, reduced }: Props) {
  const run = runs[recovery]
  const checking = run.lookups > 0
  const retry = recovery === 'retry'
  const edge = small ? 113 : 248
  const center = small ? 96 : 157
  const scale = small ? 0.59 : 1
  const statusY = small ? 165 : 259
  const previous = runs[retry ? 'stopped' : recovery === 'longer' ? 'waiting' : run.scenario]
  const serverDelay = reduced ? 0 : retry ? packetArrival(0) : checking ? 0 : 0.6
  const replyDelay = !reduced && checking ? packetArrival(1) : 0
  function heading(actor: string, delay: number) {
    const title = (id: string) => (
      <text y={small ? 23 : 41} data-label="">
        {actor} · {id}
      </text>
    )
    return (
      <Reveal after={retry ? delay : 0} before={title('R7')}>
        {title(retry ? 'R8' : 'R7')}
      </Reveal>
    )
  }
  return (
    <g>
      <Label
        x={0}
        y={small ? 49 : 62}
        text={small ? 'Link lost' : 'R7 · Stream lost'}
        padding={small ? 7 : 16}
        fill="#ffd6ca"
        size={small ? 16 : 19}
      />
      <g transform={`translate(0 ${center}) scale(${small ? 0.76 : 1})`}>
        <Cable small={small} port={small ? 77 : 156} y={0} reduced />
      </g>
      <g id="server" transform={`translate(${-edge} 0)`}>
        {heading('Server', serverDelay)}
        <g transform={`translate(0 ${center}) scale(${scale})`} data-art="">
          <Server />
          <Reveal
            after={serverDelay}
            before={<Activity status={retry ? 'Cancelled' : 'Generating'} reduced={reduced} />}
          >
            <Activity status={run.server} reduced={reduced} />
          </Reveal>
        </g>
        <g transform={`translate(0 ${statusY})`} data-server="">
          <Reveal
            after={serverDelay}
            before={
              <Snapshot small={small} status={retry ? 'Cancelled' : 'Generating'} text="At noon." />
            }
          >
            <Snapshot
              small={small}
              status={run.server}
              text={run.serverText}
              writing={!checking && !reduced}
            />
          </Reveal>
        </g>
      </g>
      <g id="app" transform={`translate(${edge} 0)`}>
        {heading('App', replyDelay)}
        <g transform={`translate(0 ${center}) scale(${scale})`} data-art="">
          <CafeDesk />
        </g>
        <g transform={`translate(0 ${statusY})`} data-app="">
          <Reveal
            after={replyDelay}
            before={<Snapshot small={small} status={previous.app} text={previous.reply} />}
          >
            <Snapshot small={small} status={run.app} text={run.reply} />
          </Reveal>
        </g>
      </g>
      {checking ? (
        <Lookup recovery={recovery} small={small} reduced={reduced} />
      ) : (
        <g data-missing="">
          {!reduced && recovery === 'finished' && (
            <g opacity="0" data-missed-confirmation="">
              <circle r={small ? 11 : 16} fill="var(--mint)" stroke="#27221f" strokeWidth="2" />
              <path
                d="M-5 0l4 4 7 -8"
                fill="none"
                stroke="#27221f"
                strokeWidth="3"
                strokeLinecap="round"
              />
              <animateMotion
                begin={serverDelay + 's'}
                dur=".75s"
                path={`M${small ? -69 : -156} ${center}H${small ? -25 : -39}`}
                fill="freeze"
              />
              <animate
                attributeName="opacity"
                begin={serverDelay + 's'}
                values="0;1;1;0"
                keyTimes="0;.06;.84;1"
                dur=".91s"
              />
            </g>
          )}
          <Label
            x={0}
            y={small ? 275 : 393}
            text="No final status reached the app"
            size={small ? 16 : 19}
            fill="#ffd6ca"
          />
          <text data-label="" y={small ? 332 : 455} fontSize={small ? 16 : 19}>
            Try all three server outcomes
          </text>
        </g>
      )}
    </g>
  )
}
