import {
  batches,
  challenge,
  selection,
  fullReply,
  shortReply,
  secondMs,
  budgetMs,
  measure,
  original,
  questionText,
  runs,
  seconds,
  windowSeconds,
  type Timing,
} from '../fixtures/L06'
import { Label, Model, Paint } from './Artwork'
import { CafeDesk, Server } from './ReplyArt'
import { Memory, Stopwatch } from './TimingArt'
import type { Scene } from './state'

type Layout = { small: boolean; reduced: boolean }
const ink = '#27221f'
const baseline = measure(original)
// Slow the visual replay. The printed times always come from the simulated request.
const tokenDelay = 180
const longest = Math.max(...runs.map((run) => measure(run.timing).finishMs))

export function TimingControls({
  scene,
  go,
  replay,
}: {
  scene: Scene
  go: (index: number, variant: string) => void
  replay?: () => void
}) {
  const [run, short] = scene.variant.id.split('_')
  const delivery = scene.step.key === 'reply'
  if (scene.step.key !== 'compare' && !delivery) return null
  const choices = delivery
    ? [
        { id: selection(run, false), label: 'Full reply' },
        { id: selection(run, true), label: 'Short reply' },
      ]
    : runs.map((r) => ({ id: selection(r.id, !!short), label: r.label }))
  return (
    <div
      className="tokenSwitch timingControls"
      role="group"
      aria-label={delivery ? 'Choose reply length' : 'Change the request'}
    >
      {choices.map(({ id, label }) => {
        const selected = scene.variant.id === id
        return (
          <button
            key={id}
            className={selected ? 'primary' : 'raised'}
            aria-pressed={selected}
            onClick={() => (selected && replay ? replay() : go(scene.index, id))}
          >
            {label}
          </button>
        )
      })}
    </div>
  )
}

function StopwatchScene({ small, reduced, check }: Layout & { check: boolean }) {
  const x = small ? 150 : 260
  const y = small ? 320 : 365
  return (
    <g id={check ? 'check' : 'app'}>
      <Label
        x={0}
        y={small ? 36 : 44}
        size={small ? 19 : 23}
        text={check ? 'New reply' : questionText}
        fill="var(--sky)"
      />
      {!check && (
        <g
          data-art=""
          transform={small ? 'translate(-73 175) scale(1.05)' : 'translate(-103 211) scale(1.48)'}
        >
          <CafeDesk />
        </g>
      )}
      <g
        data-art=""
        transform={
          check
            ? small
              ? 'translate(0 172) scale(.9)'
              : 'translate(0 205) scale(1.12)'
            : small
              ? 'translate(96 175) scale(.7)'
              : 'translate(125 211) scale(1.03)'
        }
      >
        <Stopwatch reduced={reduced} />
      </g>
      <g transform={`translate(0 ${y})`}>
        <path
          d={`M${-x} 0H${x - 11}`}
          stroke="var(--ink)"
          strokeWidth="2.5"
          markerEnd="url(#direction)"
        />
        {[-x, x].map((cx, i) => (
          <g key={cx}>
            <circle
              cx={cx}
              r="7"
              stroke={ink}
              strokeWidth="2"
              fill={i ? 'var(--mint)' : 'var(--apricot)'}
            />
            <text data-label="" x={cx} textAnchor={i ? 'end' : 'start'} y={small ? -34 : -20}>
              {i ? (check ? 'Last token' : 'First token') : check ? 'First token' : 'Send'}
            </text>
            <text data-label="" x={cx} textAnchor={i ? 'end' : 'start'} y="34">
              {i ? (check ? '? s' : '“At”') : check ? seconds(challenge.firstMs) : '0 s'}
            </text>
          </g>
        ))}
        <Label
          x={0}
          y={0}
          text={check ? challenge.tokensPerSecond + ' tokens/s' : 'How long?'}
          size={small ? 16 : 20}
          fill={check ? 'var(--mint)' : 'var(--violet)'}
        />
        <text data-label="" y={small ? 79 : 85}>
          {check
            ? challenge.outputTokens + ' tokens in total'
            : 'Chat + question · ' + original.inputTokens + ' tokens'}
        </text>
      </g>
    </g>
  )
}

// All lanes start at Send. A boundary marks the first token, each green cell one later interval.
function Lane({
  timing,
  width,
  spanMs,
  stream,
  reduced,
  phase,
}: {
  timing: Timing
  width: number
  spanMs: number
  stream: boolean
  reduced: boolean
  phase?: string
}) {
  const t = measure(timing)
  const scale = width / spanMs
  const queue = scale * t.queueMs
  const first = scale * t.firstMs
  const queued = phase === 'queue'
  const firstSeen = phase === 'cache' || phase === 'decode' || phase === 'reply'
  const end = queued ? queue : stream ? scale * t.finishMs : first
  const start = firstSeen ? first : phase === 'prefill' ? queue : 0
  const duration =
    phase === 'reply' ? t.intervals * tokenDelay : phase ? 900 : (end - start) / scale
  const moving = !reduced && phase !== 'cache'
  return (
    <g data-lane={t.firstMs} stroke={ink} strokeWidth="2" strokeLinejoin="round">
      {phase && phase !== 'reply' && (
        <path d={`M0 0H${width}`} stroke="var(--line)" strokeWidth="2" strokeDasharray="5 6" />
      )}
      <rect x="1" y="-16" height="38" width={end} rx="7" fill={ink} />
      <rect
        data-queue={t.queueMs}
        y="-19"
        height="38"
        width={queue + (queued ? 0 : 5)}
        rx="7"
        fill="url(#butter)"
      />
      {!queued && (
        <path
          data-prefill={t.prefillMs}
          d={`M${queue} -19H${first}V19H${queue}Z`}
          fill="url(#lilac)"
        />
      )}
      {stream &&
        Array.from({ length: t.intervals }, (_, i) => (
          <rect
            key={i}
            data-gap={i + 1}
            x={first + i * t.gapMs * scale}
            y="-19"
            width={t.gapMs * scale}
            height="38"
            fill="url(#green)"
            strokeWidth="1.45"
          >
            {!reduced && (
              <set
                attributeName="fill"
                to="#fffbf3"
                dur={
                  (firstSeen ? ((i + 1) * duration) / t.intervals : t.firstMs + (i + 1) * t.gapMs) +
                  'ms'
                }
              />
            )}
          </rect>
        ))}
      {!queued && (
        <g data-first={t.firstMs} transform={`translate(${first} 0)`}>
          <path d="M0 -34V27" stroke="var(--ink)" strokeWidth="5" />
          <path d="M0 -34V27" stroke={ink} strokeWidth="3" />
          <path d="M-9 -34L0 -43L9 -34L0 -25Z" fill="var(--sky)" />
          {moving && !firstSeen && (
            <set attributeName="opacity" to="0" dur={(phase ? duration : t.firstMs) + 'ms'} />
          )}
        </g>
      )}
      {moving && (
        <g opacity="0" aria-hidden="true">
          <circle data-clock="" cy="-18" r="6" fill="#fffdf7" strokeWidth="2.5">
            <animate attributeName="cx" from={start} to={end} dur={duration + 'ms'} />
          </circle>
          <set attributeName="opacity" to="1" dur={duration + 'ms'} />
        </g>
      )}
    </g>
  )
}

// The app stays on the right. Cache is a close-up at the first-token boundary.
function Work({ phase, small, reduced }: Layout & { phase: string }) {
  const edge = small ? 113 : 210
  const queue = phase === 'queue'
  const cache = phase === 'cache'
  const decode = phase === 'decode'
  const left = queue ? 'Busy server' : 'Model'
  const right = cache ? 'KV cache' : 'Your app'
  const action = queue ? 'Send' : cache ? 'Saved' : decode ? '“noon”' : '“At”'
  const work = queue ? 'In line' : decode ? 'Chat + “At”' : original.inputTokens + ' tokens'
  const result = queue
    ? 'No text yet'
    : cache
      ? original.inputTokens + ' positions'
      : decode
        ? fullReply.slice(0, 2).join('').trim()
        : fullReply[0].trim()
  const port = edge - (small ? 74 : 110)
  const from = queue ? port : -port
  return (
    <g transform={`translate(0 ${small ? 84 : 96})`}>
      <g
        data-art=""
        id={queue ? 'server' : 'model'}
        transform={`translate(${-edge} ${queue ? 9 : -12}) scale(${small ? 0.66 : 0.92})`}
      >
        {queue ? <Server /> : <Model locked={false} />}
      </g>
      <g
        data-art=""
        id={cache ? 'cache' : 'app'}
        transform={`translate(${edge} 9) scale(${small ? 0.7 : 1})`}
      >
        {cache ? <Memory /> : <CafeDesk />}
      </g>
      <Label
        x={0}
        y={-30}
        text={action}
        padding={small ? 8 : 14}
        size={small ? 16 : 21}
        fill={queue ? 'var(--sky)' : 'var(--mint)'}
      />
      <path
        d={`M${from} 9H${-from}`}
        stroke="var(--ink)"
        strokeWidth="2"
        markerEnd="url(#direction)"
      />
      {!reduced && (
        <circle
          cy="9"
          r="6"
          stroke={ink}
          strokeWidth="2"
          fill={queue ? 'var(--sky)' : 'var(--mint)'}
          opacity="0"
        >
          <animate attributeName="cx" from={from} to={-from} dur=".9s" />
          <set attributeName="opacity" dur=".9s" to="1" />
        </circle>
      )}
      <g transform={`translate(0 ${small ? 87 : 112})`}>
        <text data-label="" x={-edge}>
          {left}
        </text>
        <text data-label="" x={edge}>
          {right}
        </text>
        <Label
          x={-edge}
          y={35}
          text={work}
          size={small ? 16 : 19}
          padding={small ? 8 : 14}
          fill={queue ? 'var(--apricot)' : 'var(--violet)'}
        />
        <g data-result={result}>
          <Label
            x={edge}
            y={35}
            text={result}
            size={small ? 16 : 19}
            padding={small ? 8 : 14}
            fill={queue ? 'var(--neutral)' : 'var(--mint)'}
          >
            {decode ? (
              <>
                {fullReply[0].trim()}
                <tspan data-next="">
                  {fullReply[1]}
                  {!reduced && <set attributeName="opacity" dur=".9s" to="0" />}
                </tspan>
              </>
            ) : null}
          </Label>
          {phase === 'prefill' && !reduced && <set attributeName="opacity" dur=".9s" to="0" />}
        </g>
      </g>
    </g>
  )
}

// Reveal text and the corresponding gap on the same SVG clock.
// Pre-position every line so no word moves when a later token appears.
function ReplyText({ small, reduced, tokens }: Layout & { tokens: string[] }) {
  const count = tokens.length
  const size = small ? 17 : 22
  const max = small ? 29 : 41
  const left = small ? -150 : -284
  const height = small ? 167 : 188
  let row = 0,
    column = 0
  return (
    <g id="app">
      <rect
        x={left - 16}
        y="14"
        width={32 - left * 2}
        height={height + 27}
        rx="14"
        fill="var(--sheet)"
        stroke="var(--line)"
        strokeWidth="1.7"
      />
      <text data-label="" x={left} y="50" textAnchor="start">
        Your app
      </text>
      <text data-label="" x={-left} y="50" textAnchor="end">
        {baseline.tokensPerSecond} tokens/s
      </text>
      <path d={`M${left} 66H${-left}`} stroke="var(--line)" />
      <g fontSize={size} textAnchor="start" data-reply={tokens.join('').trim()}>
        {tokens.map((part, i) => {
          if (column + part.length > max) {
            row++
            column = 0
          }
          const text = part.trim()
          if (column && part.startsWith(' ')) column++
          const x = left + column * size * 0.6
          const y = (small ? 96 : 108) + row * (small ? 30 : 42)
          column += text.length
          return (
            <g key={i} data-token={i + 1}>
              {i === 0 && (
                <rect
                  x={x - 5}
                  y={y - size - 2}
                  width={size * 1.2 + 10}
                  height={size + 9}
                  fill="var(--sky)"
                  rx="4"
                />
              )}
              <text x={x} y={y} fill={i === 0 ? ink : 'var(--ink)'}>
                {text}
              </text>
              {i > 0 && !reduced && (
                <set attributeName="opacity" to="0" dur={i * tokenDelay + 'ms'} />
              )}
            </g>
          )
        })}
      </g>
      {count === shortReply.length && (
        <g transform={`translate(0 ${small ? 156 : 171})`}>
          {tokens.map((part, i) => {
            const x = (i - 1) * (small ? 116 : 195)
            return (
              <g key={part}>
                {i > 0 && (
                  <text data-label="" x={x - (small ? 58 : 97)} y="6" fontSize={small ? 15 : 19}>
                    {baseline.gapMs} ms
                  </text>
                )}
                <Label
                  x={x}
                  y={0}
                  text={part.trim()}
                  padding={small ? 9 : 16}
                  size={small ? 16 : 21}
                  fill={i ? 'var(--mint)' : 'var(--sky)'}
                />
                {i > 0 && !reduced && (
                  <set attributeName="opacity" to="0" dur={i * tokenDelay + 'ms'} />
                )}
              </g>
            )
          })}
        </g>
      )}
    </g>
  )
}

function Trace({ phase, short, small, reduced }: Layout & { phase: string; short: boolean }) {
  const width = small ? 316 : 602
  const queue = phase === 'queue'
  const decode = phase === 'decode'
  const reply = phase === 'reply'
  const tokens = short ? shortReply : fullReply
  const timing = { ...original, outputTokens: reply ? tokens.length : decode ? 2 : 1 }
  const t = measure(timing)
  const first = (width * t.firstMs) / longest
  const description = queue
    ? 'Waiting for a turn'
    : phase === 'prefill'
      ? 'Reading the chat'
      : phase === 'cache'
        ? 'Keys and values across layers'
        : decode
          ? `${original.inputTokens} saved + 1 new = ${original.inputTokens + 1} positions`
          : `${t.intervals} × ${t.gapMs} ms = ${seconds(t.remainingMs)} after “At”`
  return (
    <>
      {reply ? (
        <ReplyText small={small} reduced={reduced} tokens={tokens} />
      ) : (
        <Work small={small} reduced={reduced} phase={phase} />
      )}
      <g transform={`translate(${-width / 2} ${small ? 306 : 354})`}>
        <text data-label="" textAnchor="start" y="-52">
          Send
        </text>
        {!queue && (
          <text data-label="" x={first} y="-52">
            “At” · {seconds(t.firstMs)}
          </text>
        )}
        {(decode || reply) && (
          <text data-label="" textAnchor="end" x={width} y="-52">
            {decode ? '1 gap' : t.intervals + ' gaps'}
          </text>
        )}
        <Lane
          timing={timing}
          width={width}
          spanMs={longest}
          stream={reply || decode}
          reduced={reduced}
          phase={phase}
        />
        {queue ? (
          <text data-label="" textAnchor="start" y="54">
            Queue · {seconds(t.queueMs)}
          </text>
        ) : decode ? (
          <text data-label="" x={width / 2} y="54">
            {seconds(t.firstMs)} + {seconds(t.gapMs)} = {seconds(secondMs)}
          </text>
        ) : reply ? (
          <text data-label="" x={width / 2} y="54">
            {t.outputTokens} tokens − 1 = {t.intervals} gaps
          </text>
        ) : (
          <StageKey timing={timing} width={width} small={small} />
        )}
        <Label
          x={width / 2}
          y={small ? 92 : 105}
          text={description}
          fill={queue ? 'var(--apricot)' : decode || reply ? 'var(--mint)' : 'var(--violet)'}
          size={small ? 16 : 20}
          padding={small ? 9 : 15}
        />
      </g>
    </>
  )
}
function StageKey({
  timing,
  width,
  small,
  highlight = false,
}: {
  timing: Timing
  width: number
  small: boolean
  highlight?: boolean
}) {
  const stages = [
    { label: 'Queue', ms: timing.queueMs, fill: 'butter' },
    { label: 'Prefill', ms: timing.prefillMs, fill: 'lilac' },
  ]
  return (
    <g transform="translate(0 53)" fontSize={small ? 16 : 19}>
      {stages.map(({ label, ms, fill }, i) => (
        <g key={label} data-label="" transform={`translate(${width * (i ? 0.77 : 0.24)} 0)`}>
          {highlight && ms !== (i ? original.prefillMs : original.queueMs) && (
            <rect
              x={small ? -77 : -98}
              y="-20"
              width={small ? 154 : 198}
              height="36"
              rx="8"
              fill="var(--caution)"
              stroke="var(--ink)"
              strokeWidth="1.8"
            />
          )}
          <rect
            x={small ? -70 : -90}
            y="-10"
            width="17"
            height="17"
            stroke={ink}
            strokeWidth="1.6"
            rx="4"
            fill={`url(#${fill})`}
          />
          <text x="12" y="5">
            {label} {seconds(ms)}
          </text>
        </g>
      ))}
    </g>
  )
}

function Comparison({
  small,
  reduced,
  timing,
  batch,
  changed,
}: Layout & { timing: Timing; batch: boolean; changed: boolean }) {
  const width = small ? 316 : 602
  const span = batch ? Math.max(...batches.map((b) => measure(b.timing).firstMs)) : longest
  const rows = batch ? batches.map((b) => b.timing) : [original, timing]
  const delta = measure(timing).firstMs - baseline.firstMs
  const cause = timing.queueMs !== original.queueMs ? 'Queue' : 'Prefill'
  const bottom = batch
    ? `Your first word by ${seconds(budgetMs)}`
    : changed
      ? `${cause} +${seconds(delta)} → “At” +${seconds(delta)}`
      : 'What moves if the input doubles?'
  return (
    <g transform={`translate(${-width / 2} 0)`}>
      {rows.map((run, i) => {
        const t = measure(run)
        const b = batches[i]
        const empty = !batch && !changed && i === 1
        return (
          <g
            key={i}
            id={'run-' + i}
            transform={`translate(0 ${(small ? 84 : 96) + i * (small ? 182 : 206)})`}
          >
            {empty ? (
              <>
                <rect
                  y="-43"
                  width={width}
                  height="100"
                  rx="12"
                  stroke="var(--line)"
                  strokeWidth="2"
                  strokeDasharray="6 6"
                  fill="var(--sheet)"
                />
                <text data-label="" x={width / 2} y="14">
                  Choose a change below
                </text>
              </>
            ) : (
              <>
                <text data-label="" y="-59" textAnchor="start">
                  {batch ? b.label : (i ? 'B' : 'A') + ' · ' + t.inputTokens + ' tokens'}
                </text>
                <g data-label="" transform={`translate(${width} -59)`}>
                  <path
                    d="M-8 0L0 -8L8 0L0 8Z"
                    transform={`translate(${small ? -140 : -168} -6)`}
                    fill="var(--sky)"
                    stroke={ink}
                    strokeWidth="2"
                  />
                  <text textAnchor="end">First · {seconds(t.firstMs)}</text>
                </g>
                <Lane
                  timing={run}
                  width={width}
                  spanMs={span}
                  stream={!batch}
                  reduced={reduced || (!batch && changed && !i)}
                />
                <StageKey timing={run} width={width} small={small} highlight={!!i && !batch} />
                {batch && (
                  <>
                    <g
                      transform={`translate(${(width * budgetMs) / span} 0)`}
                      strokeDasharray="5 4"
                    >
                      <path d="M0 -31v64" stroke="var(--ink)" strokeWidth="4.5" />
                      <path d="M0 -31v64" stroke={ink} strokeWidth="2.5" />
                    </g>
                    <text data-label="" x={width / 2} y="90" fontSize={small ? 16 : 20}>
                      Server · {b.replies} in {windowSeconds} s = {b.throughput} replies/s
                    </text>
                  </>
                )}
              </>
            )}
          </g>
        )
      })}
      <Label
        x={width / 2}
        y={batch ? (small ? 399 : 454) : small ? 384 : 436}
        text={bottom}
        size={small ? 16 : 20}
        padding={small ? 10 : 16}
        fill={batch ? 'var(--apricot)' : 'var(--sky)'}
      />
    </g>
  )
}

export function TimingDiagram({
  step,
  timing,
  selectionId,
  small,
  reduced,
}: Layout & {
  step: Pick<Scene['step'], 'key' | 'heading' | 'transcript'>
  timing: Timing
  selectionId: string
}) {
  const layout = { small, reduced }
  const key = step.key
  const [run, short] = selectionId.split('_')
  return (
    <>
      <title id="picture-title">{step.heading}</title>
      <desc id="description">{step.transcript}</desc>
      <Paint />
      <g
        transform={`translate(${small ? 185 : 380} 0)`}
        fill="var(--ink)"
        textAnchor="middle"
        fontSize={small ? 16 : 20}
        fontWeight="750"
      >
        {key === 'predict' || key === 'check' ? (
          <StopwatchScene {...layout} check={key === 'check'} />
        ) : key === 'compare' || key === 'batch' ? (
          <Comparison
            {...layout}
            batch={key === 'batch'}
            timing={timing}
            changed={run !== 'original'}
          />
        ) : (
          <Trace {...layout} phase={key} short={!!short} />
        )}
      </g>
    </>
  )
}
