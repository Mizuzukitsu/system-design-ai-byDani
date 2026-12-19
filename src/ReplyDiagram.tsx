import { endToken, endings, lesson, pieces, prompt, variantId, type Frame } from '../fixtures/L05'
import { runs, scenarios } from '../fixtures/disconnect'
import { RecoveryDiagram } from './RecoveryDiagram'
import { Label, Model, Packet, Paint, packetArrival } from './Artwork'
import { Cable, CafeDesk, Server, breakAt, pullTime } from './ReplyArt'
import type { Scene } from './state'

const ink = '#27221f'
type Step = (typeof lesson.variants)[number]['steps'][number]
type DiagramProps = { step: Step; small: boolean; reduced: boolean }

export function ReplyControls({
  scene,
  go,
  replay,
}: {
  scene: Scene
  go: (index: number, variant: string) => void
  replay?: () => void
}) {
  if (!('frame' in scene.step)) return null
  const [ending] = scene.variant.id.split('_')
  const { recovery } = scene.step.frame
  if (recovery) {
    const run = runs[recovery]
    return (
      <div
        className="tokenSwitch replyControls recoveryControls"
        role="group"
        aria-label="Compare server outcomes and recover"
      >
        {scenarios.map(({ id, label }) => (
          <button
            key={id}
            className={run.scenario === id ? 'primary' : 'raised'}
            aria-pressed={run.scenario === id}
            onClick={() =>
              id === recovery && replay ? replay() : go(scene.index, variantId(ending, id))
            }
          >
            {label}
          </button>
        ))}
        <button
          className="raised recoveryAction"
          onClick={() => go(scene.index, variantId(ending, run.next))}
        >
          {run.action}
        </button>
      </div>
    )
  }
  if (scene.step.key !== 'finish') return null
  return (
    <div className="tokenSwitch replyControls" role="group" aria-label="Compare endings">
      {endings.map(({ id, label }) => (
        <button
          key={id}
          className={id === ending ? 'primary' : 'raised'}
          aria-pressed={id === ending}
          onClick={() => (id === ending && replay ? replay() : go(scene.index, id))}
        >
          {label}
        </button>
      ))}
    </div>
  )
}

function SpaceMark({ x }: { x: number }) {
  return <path transform={`translate(${x} 3)`} d="M-4 -1V4H4V-1" fill="none" />
}

function Tile({
  x,
  width,
  value,
  small,
  next = false,
}: {
  x: number
  width: number
  value: string
  small: boolean
  next?: boolean
}) {
  const space = value.startsWith(' ')
  const blank = value === '?'
  const h = small ? 34 : 40
  const face = blank ? 'paper' : value === prompt ? 'sky' : value === endToken ? 'lilac' : 'butter'
  const side = face === 'sky' ? 'blue' : face === 'lilac' ? 'violet' : 'gold'
  return (
    <g
      transform={`translate(${x} 0)`}
      data-tile={value}
      stroke={ink}
      strokeWidth={small ? 1.65 : 2}
    >
      {!blank && (
        <rect x={-width / 2} y={4 - h / 2} width={width} height={h} rx="8" fill={`url(#${side})`} />
      )}
      <rect
        x={-width / 2}
        y={-h / 2}
        width={width}
        height={h}
        rx="8"
        fill={`url(#${face})`}
        strokeDasharray={blank ? '5 4' : undefined}
      />
      {space && <SpaceMark x={(1 - value.length) * (small ? 5 : 6)} />}
      <text
        x={space ? (small ? 6 : 8) : 0}
        y={small ? 6 : 7}
        fill={ink}
        stroke="none"
        fontSize={small ? 16 : 20}
        fontWeight={next ? 800 : 650}
      >
        {value.trim()}
      </text>
    </g>
  )
}

function Opening({ small }: { small: boolean }) {
  const left = small ? -76 : -92
  return (
    <g id="prompt">
      <text data-label="" y={small ? 24 : 30}>
        Your prompt
      </text>
      <Label x={0} y={small ? 58 : 66} text={prompt} size={22} fill="var(--sky)" />
      <g data-art="" transform={`translate(0 ${small ? 194 : 229}) scale(${small ? 1.18 : 1.48})`}>
        <CafeDesk />
      </g>
      <g transform={`translate(0 ${small ? 346 : 405})`}>
        <text data-label="" x={left} y="-38">
          First reply token
        </text>
        <Tile x={left} value={pieces[0]} width={108} small={false} />
        <path
          d={small ? 'M-10 0H33' : 'M-26 0H33'}
          stroke="var(--ink)"
          strokeWidth="2"
          markerEnd="url(#direction)"
        />
        <text data-label="" x="100" y="-38">
          The rest
        </text>
        <Tile x={100} value="?" width={108} small={false} />
        <g transform={`translate(${left} 52)`} data-label="">
          <g stroke="var(--ink)" strokeWidth="2.5">
            <SpaceMark x={small ? -63 : -74} />
          </g>
          <text x="10" y="6">
            = one space
          </text>
        </g>
      </g>
    </g>
  )
}

function Quiz({ small }: { small: boolean }) {
  const x = small ? 95 : 252
  const y = small ? 135 : 231
  return (
    <g id="check">
      <g data-art="" transform={`translate(${-x} ${y}) scale(${small ? 0.82 : 1.04})`}>
        <Server />
      </g>
      <g data-art="" transform={`translate(${x} ${y}) scale(${small ? 0.82 : 1.04})`}>
        <CafeDesk />
      </g>
      <Label x={-x} y={y + (small ? 75 : 95)} text="Server" fill="var(--sky)" />
      <Label x={x} y={y + (small ? 75 : 95)} text="App" />
      <g transform={`translate(0 ${small ? 294 : 205})`}>
        <text data-label="" y="-39">
          Stream messages
        </text>
        {[1, 2].map((n) => (
          <g
            key={n}
            data-envelope={n}
            transform={`translate(${n === 1 ? -48 : 48} 0)`}
            stroke={ink}
            strokeWidth="2"
            strokeLinejoin="round"
          >
            <rect x="-36" y="-22" width="72" height="46" rx="6" fill="url(#sky)" />
            <path d="M-34 21L0 -5L34 21M-34 -20L0 5L34 -20" fill="url(#paper)" />
            <circle r="13" cy="3" fill="var(--apricot)" />
            <text y="9" stroke="none" fill={ink}>
              {n}
            </text>
          </g>
        ))}
        <path
          d={small ? 'M-142 0h44M98 0h44' : 'M-149 0h51M98 0h51'}
          stroke="var(--ink)"
          strokeWidth="2"
          markerEnd="url(#direction)"
        />
      </g>
      <Label
        x={0}
        y={small ? 378 : 411}
        text="Generated tokens · ?"
        size={small ? 18 : 21}
        fill="var(--violet)"
      />
    </g>
  )
}

// In row n, the prefix contains exactly the outputs of rows 1 through n−1.
function Predictions({ step, small, reduced }: DiagramProps) {
  const { tokens, outcome } = step.frame
  const rows = [...tokens]
  const preview = step.key === 'first' || step.key === 'second'
  if (preview || step.key === 'stream') rows.push('?')
  if (outcome === 'complete') rows.push(endToken)
  const xs = small ? [82, 162, 222, 270] : [279, 398, 493, 577]
  const widths = small ? [108, 40, 66, 18] : [150, 68, 102, 46]
  const output = small ? 331 : 691
  return (
    <g id="model">
      {!small && (
        <>
          <g data-art="" transform="translate(85 126) scale(.72)">
            <Model locked={false} />
          </g>
          <Label x={85} y={223} text="Model" fill="var(--violet)" />
        </>
      )}
      <text data-label="" x={xs[0]} y={small ? 28 : 33}>
        Prompt
      </text>
      <text data-label="" x={small ? 210 : 475} y={small ? 28 : 33}>
        Reply so far
      </text>
      <text data-label="" x={output} y={small ? 28 : 33}>
        {small ? 'Next' : 'Next token'}
      </text>
      {rows.map((token, i) => {
        const input = [prompt, ...tokens.slice(0, i)]
        const start = xs[i] + widths[i] / 2 + (small ? 4 : 12)
        const end = output - (small ? 38 : 68)
        const path = `M${start} 0H${end}`
        const active =
          !reduced && i === tokens.length - 1 && step.events.some((e) => e.target === 'prefix')
        return (
          <g
            key={i}
            id={'prediction-' + (i + 1)}
            transform={`translate(0 ${small ? 64 + i * 53 : 83 + i * 61})`}
          >
            <text data-label="" x={small ? 13 : 177} y="6">
              {i + 1}
            </text>
            <g data-input={input.join('')}>
              {input.map((v, j) => (
                <Tile key={j} x={xs[j]} width={widths[j]} value={v} small={small} />
              ))}
            </g>
            <path
              d={path}
              stroke="var(--ink)"
              strokeWidth={small ? 1.6 : 2}
              markerEnd="url(#direction)"
            />
            {active && <Packet color={0} path={path} order={0} />}
            <g data-choice={token}>
              <Tile x={output} width={small ? 66 : 110} value={token} small={small} next />
              {active && <Arrival />}
            </g>
            {token === '?' && preview && !reduced && (
              <animate attributeName="opacity" values="0;0;1" keyTimes="0;.82;1" dur="1.3s" />
            )}
          </g>
        )
      })}
      {step.key === 'first' && (
        <g transform={`translate(${xs[1] - (small ? 10 : 12)} ${small ? 117 : 144})`}>
          <path
            d="M0 29V53"
            fill="none"
            stroke="var(--ink)"
            strokeWidth="2"
            markerStart="url(#direction)"
          />
          <Label
            x={0}
            y={76}
            text="One token = space + At"
            size={small ? 16 : 18}
            fill="var(--apricot)"
          />
          {!reduced && (
            <animate attributeName="opacity" values="0;0;1" keyTimes="0;.85;1" dur="1.52s" />
          )}
        </g>
      )}
      {step.key === 'stream' && (
        <g>
          <Label
            x={small ? 185 : 456}
            y={small ? 223 : 266}
            text="The app hides the first space"
            size={small ? 16 : 18}
            fill="var(--mint)"
          />
          {!reduced && <Arrival />}
        </g>
      )}
      {(outcome === 'limit' || (step.key === 'third' && tokens.length < pieces.length)) && (
        <Label
          x={small ? 185 : 456}
          y={small ? 183 : 216}
          text="2-token limit reached"
          fill="var(--apricot)"
        />
      )}
    </g>
  )
}

function Status({ outcome, small }: { outcome: Frame['outcome']; small: boolean }) {
  const [label, colour, icon] = {
    pending: ['In progress', 'var(--neutral)', 'M-5 0h.1M0 0h.1M5 0h.1'],
    complete: ['Complete', 'var(--mint)', 'M-5 0l4 4 7 -8'],
    limit: ['Token limit', 'var(--apricot)', 'M0 -5V1M0 5v.1'],
    unknown: ['Unknown', '#ffd6ca', 'M-4 -3a4 4 0 1 1 5 4L0 2M0 6v.1'],
    cancelled: ['Cancelled', '#ffd6ca', 'M-4 -4L4 4M4 -4L-4 4'],
  }[outcome]
  const width = label.length * (small ? 9 : 11) + (small ? 41 : 58)
  return (
    <g data-outcome={outcome} transform={`translate(0 ${small ? 398 : 460})`}>
      <rect
        x={-width / 2}
        y="-16"
        width={width}
        height="34"
        rx="17"
        fill={colour}
        stroke={ink}
        strokeWidth="2"
      />
      <path
        d={icon}
        transform={`translate(${20 - width / 2} 1)`}
        fill="none"
        stroke={ink}
        strokeWidth="3"
        strokeLinecap="round"
      />
      <text x="11" y="7" fontSize={small ? 15 : 18} fill={ink}>
        {label}
      </text>
    </g>
  )
}

// Reveal the new text or status only after its packet arrives.
function Arrival({ order = 0 }: { order?: number }) {
  const duration = packetArrival(order) + 0.22
  return (
    <animate
      attributeName="opacity"
      values="0;0;1"
      keyTimes={`0;${1 - 0.22 / duration};1`}
      dur={duration + 's'}
    />
  )
}

// The app already has both text events. Animate the connection itself, since
// the app has no evidence that the server generated or sent a final status.
function Disconnect({ small, reduced, port }: { small: boolean; reduced: boolean; port: number }) {
  const y = small ? 347 : 402
  const banner = `translate(${small ? 0 : 76} ${small ? 223 : 266})`
  return (
    <g id="disconnect">
      {!reduced && (
        <g transform={banner} opacity="0" data-waiting="">
          <Label
            x={0}
            y={0}
            text="Waiting for final status…"
            fill="var(--neutral)"
            size={small ? 16 : 19}
          />
          <set attributeName="opacity" to="1" dur={breakAt + 's'} />
        </g>
      )}
      <g transform={banner} data-lost="">
        <Label
          x={0}
          y={0}
          text="Connection lost · No final status"
          fill="#ffd6ca"
          size={small ? 16 : 19}
        />
        {!reduced && <set attributeName="opacity" to="0" dur={breakAt + 's'} />}
      </g>
      <Cable small={small} reduced={reduced} port={port} y={y} />
    </g>
  )
}

// Keep the leading space in the server buffer and the first event. Only the app trims it.
function Payload({ value, size, number }: { value: string; size: number; number?: number }) {
  const prefix = number ? number + '│' : ''
  const space = value.startsWith(' ')
  const text = value.trimStart()
  return (
    <g data-payload={value}>
      <Label
        x={0}
        y={0}
        text={prefix + (space ? '\u00a0' : '') + text}
        size={size}
        padding={size === 16 ? 7 : 16}
        fill={number ? 'var(--sky)' : 'var(--apricot)'}
      />
      {space && (
        <g stroke={ink} strokeWidth="2">
          <SpaceMark x={(prefix.length - text.length) * size * 0.3} />
        </g>
      )}
    </g>
  )
}

function Delivery({ step, small, reduced }: DiagramProps) {
  const { messages, outcome, tokens } = step.frame
  const waiting = !messages.length
  const interrupted = outcome === 'unknown'
  const moving = !reduced && step.events.some((e) => e.target === 'app')
  const order = step.key === 'third' ? 1 : 0
  const edge = small ? 135 : 280
  const y = small ? 338 : 389
  const port = small ? 88 : 192
  const path = `M${-port} ${y}H${port}`
  const showing = messages.join('').trim()
  return (
    <g>
      <g id="server">
        <g data-art="" transform={`translate(${-edge} ${y}) scale(${small ? 0.45 : 0.73})`}>
          <Server />
        </g>
        <Label
          x={-edge}
          y={small ? 398 : 460}
          text="Server"
          size={small ? 15 : 18}
          fill="var(--sky)"
        />
      </g>
      <text data-label="" y={small ? 269 : 321}>
        {waiting ? 'Held by server' : step.key === 'finish' ? 'Text received' : 'Text events'}
      </text>
      <g transform={`translate(0 ${small ? 302 : 356})`}>
        {waiting ? (
          <g>
            <Payload value={tokens.join('')} size={small ? 16 : 20} />
            {!reduced && <Arrival />}
          </g>
        ) : (
          messages.map((message, i) => (
            <g
              key={i}
              data-message={message}
              transform={`translate(${i ? (small ? 61 : 85) : small ? -31 : -47} 0)`}
            >
              <Payload value={message} number={i + 1} size={small ? 16 : 20} />
              {moving && order === 1 && i === 1 && <Arrival />}
            </g>
          ))
        )}
      </g>
      {interrupted ? (
        <Disconnect small={small} reduced={reduced} port={port} />
      ) : (
        <path
          d={path}
          fill="none"
          stroke="var(--ink)"
          strokeWidth="2"
          strokeDasharray={waiting ? '6 6' : undefined}
          markerEnd={waiting ? undefined : 'url(#direction)'}
        />
      )}
      {moving && <Packet order={order} color={outcome === 'limit' ? 0 : 1} path={path} />}
      <g id="app">
        <g data-art="" transform={`translate(${edge} ${y}) scale(${small ? 0.45 : 0.73})`}>
          <CafeDesk />
        </g>
        {moving && order === 1 && (
          <g opacity="0" aria-hidden="true" data-previous-reply="">
            <Label
              x={small ? 130 : edge}
              y={small ? 398 : 460}
              text={messages[0].trim()}
              size={small ? 16 : 18}
              padding={small ? 7 : 16}
            />
            <set attributeName="opacity" to="1" dur={packetArrival(order) + 's'} />
          </g>
        )}
        <g data-reply={showing}>
          <Label
            x={small ? 130 : edge}
            y={small ? 398 : 460}
            text={showing || 'App'}
            size={small ? 16 : 18}
            padding={small ? 7 : 16}
          />
          {moving && step.key !== 'finish' && <Arrival order={order} />}
        </g>
      </g>
      <g>
        <Status outcome={outcome} small={small} />
        {interrupted && !reduced && (
          <set attributeName="opacity" to="0" dur={breakAt + pullTime + 's'} />
        )}
        {moving && step.key === 'finish' && <Arrival />}
      </g>
    </g>
  )
}

export function ReplyDiagram({ step, small, reduced }: DiagramProps) {
  const intro = step.key === 'predict'
  const quiz = step.key === 'check'
  const { recovery } = step.frame
  return (
    <>
      <title id="picture-title">
        {recovery
          ? 'After Disconnect · What the server knows and what the app sees'
          : intro
            ? 'A question at the café'
            : quiz
              ? 'A new stream log'
              : 'Model predictions and messages to the app'}
      </title>
      <desc id="description">{step.transcript}</desc>
      <Paint />
      <g fill="var(--ink)" fontWeight="750" fontSize={small ? 16 : 19} textAnchor="middle">
        {!intro && !quiz && !recovery && (
          <Predictions step={step} reduced={reduced} small={small} />
        )}
        <g transform={`translate(${small ? 185 : 380} 0)`}>
          {recovery ? (
            <RecoveryDiagram recovery={recovery} small={small} reduced={reduced} />
          ) : intro ? (
            <Opening small={small} />
          ) : quiz ? (
            <Quiz small={small} />
          ) : (
            <Delivery step={step} small={small} reduced={reduced} />
          )}
          {(intro || quiz) && !reduced && (
            <animate attributeName="opacity" values=".4;1" dur=".22s" />
          )}
        </g>
      </g>
    </>
  )
}
